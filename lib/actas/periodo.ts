/**
 * Reglas del periodo que certifica un acta.
 *
 * El hospital certifica de tres formas distintas y **no son intercambiables**:
 *
 *   CALENDARIO — 1 al último día del mes; se paga el mes íntegro.
 *   CORTE      — día 10 de un mes al 9 del siguiente, para alinear el pago con
 *                el corte de nómina de la ESE; se paga el mes íntegro.
 *   HORAS      — el mes sólo es etiqueta; se certifican las horas cumplidas y
 *                el pago es proporcional.
 *
 * El contrato 338 real certifica por corte (`10 DE OCTUBRE AL 09 DE
 * DICIEMBRE DEL 2024` en el acta), y los médicos y técnicos por horas cumplen
 * menos de lo contratado y se liquidan al prorrateo. Imprimir en un acta de
 * horas las fechas de un calendario, o pagar mes completo a quien cumplió
 * media jornada, son los dos errores que este módulo existe para evitar.
 *
 * Todo es aritmética pura sobre fechas UTC: sin Prisma, sin Excel, sin Date
 * local. Se puede probar sin base de datos y sirve igual para el `.xlsx`, el
 * PDF y la pantalla.
 */

export type BasePeriodo = "CALENDARIO" | "CORTE" | "HORAS";

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** Día en que empieza el corte administrativo de nómina. */
export const DIA_CORTE = 10;
/** Día en que termina el corte administrativo de nómina. */
export const DIA_FIN_CORTE = 9;

/** Nombre de la base, para la UI y para el texto del acta. */
export const ETIQUETA_BASE: Record<BasePeriodo, string> = {
  CALENDARIO: "Mes calendario",
  CORTE: "Corte día 10",
  HORAS: "Cumplimiento de horas",
};

/** Explicación corta para quien configura el contrato. */
export const DESCRIPCION_BASE: Record<BasePeriodo, string> = {
  CALENDARIO: "Certifica del 1 al último día del mes y paga el valor mensual íntegro.",
  CORTE:
    "Certifica del día 10 de un mes al 9 del siguiente, para coincidir con el " +
    "corte de nómina de la ESE. Paga el valor mensual íntegro.",
  HORAS:
    "El mes es sólo una etiqueta: certifica las horas cumplidas y paga " +
    "proporcional a las horas contratadas.",
};

/* ------------------------------------------------------------------ */
/* Fechas                                                              */
/* ------------------------------------------------------------------ */

/** Último día del mes (mes 1-based), calculado en UTC. */
export function ultimoDiaDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
}

/**
 * Fechas que certifica el acta para un mes de referencia.
 *
 * En `CORTE` el `periodo` guardado es el mes en que **empieza** el corte y el
 * acta termina el 9 del siguiente — que es justo como lo escribe el formato
 * real del hospital.
 *
 * Se devuelven fechas en medianoche UTC, igual que las que devuelve Prisma
 * para `@db.Date`, para que formatearlas no dependa de la zona horaria.
 */
export function fechasPeriodo(
  base: BasePeriodo,
  anio: number,
  mes: number,
): { desde: Date; hasta: Date } {
  if (base === "CORTE") {
    const proximo = mes === 12 ? 1 : mes + 1;
    const anioProximo = mes === 12 ? anio + 1 : anio;
    return {
      desde: new Date(Date.UTC(anio, mes - 1, DIA_CORTE)),
      hasta: new Date(Date.UTC(anioProximo, proximo - 1, DIA_FIN_CORTE)),
    };
  }

  // CALENDARIO y HORAS comparten fechas: en HORAS el rango sirve para saber de
  // qué mes son las horas, pero lo que se certifica es la cantidad.
  return {
    desde: new Date(Date.UTC(anio, mes - 1, 1)),
    hasta: new Date(Date.UTC(anio, mes - 1, ultimoDiaDelMes(anio, mes))),
  };
}

/* ------------------------------------------------------------------ */
/* Texto                                                               */
/* ------------------------------------------------------------------ */

/** `fechaLarga` con el día en dos dígitos, como lo imprime el formato. */
export const fechaLargaCero = (d: Date): string =>
  `${String(d.getUTCDate()).padStart(2, "0")} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;

/** '2024-10' → 'octubre de 2024'. */
export function mesALetras(periodo: string): string {
  const [anio, mes] = periodo.split("-");
  const i = Number(mes) - 1;
  if (!Number.isFinite(i) || i < 0 || i > 11) return periodo;
  return `${MESES[i]} de ${anio}`;
}

/** Formato de horas que usan los contratos: 160, 160.50. */
export const horasLegible = (h: number): string =>
  Number.isInteger(h) ? String(h) : h.toFixed(2).replace(/\.?0+$/, "");

/**
 * Texto del periodo tal como debe ir impreso en el acta.
 *
 * Varía con la base porque lo que se certifica cambia:
 *
 *   CALENDARIO → "MES DE OCTUBRE DE 2026 (01 DE OCTUBRE DE 2026 AL 31 DE OCTUBRE DE 2026)"
 *   CORTE      → "CORTE DEL 10 DE SEPTIEMBRE DE 2026 AL 09 DE OCTUBRE DE 2026"
 *   HORAS      → "MES DE OCTUBRE DE 2026 — 120 HORAS CERTIFICADAS DE 160 CONTRATADAS EN EL MES"
 *
 * En HORAS se compara contra las horas **del mes**, no contra el total del
 * contrato: decir "120 de 1920" en un acta mensual no explica nada.
 */
export function etiquetaPeriodo(
  base: BasePeriodo,
  desde: Date,
  hasta: Date,
  horas?: { certificadas: number; horasMensuales?: number | null },
): string {
  if (base === "CORTE") {
    return `CORTE DEL ${fechaLargaCero(desde).toUpperCase()} AL ${fechaLargaCero(hasta).toUpperCase()}`;
  }

  const mes = `${MESES[desde.getUTCMonth()]} de ${desde.getUTCFullYear()}`.toUpperCase();

  if (base === "HORAS" && horas) {
    const certificadas = horasLegible(horas.certificadas);
    const mensual =
      horas.horasMensuales != null && horas.horasMensuales > 0
        ? ` DE ${horasLegible(horas.horasMensuales)} CONTRATADAS EN EL MES`
        : "";
    return `MES DE ${mes} — ${certificadas} HORAS CERTIFICADAS${mensual}`;
  }

  return `MES DE ${mes} (${fechaLargaCero(desde).toUpperCase()} AL ${fechaLargaCero(hasta).toUpperCase()})`;
}

/* ------------------------------------------------------------------ */
/* Valor                                                               */
/* ------------------------------------------------------------------ */

export interface EntradaValor {
  /** Valor total del contrato. */
  valorTotal: number;
  /** Meses que dura el contrato, para repartir el valor. */
  mesesContrato: number;
  /** Horas de **todo** el contrato, no del mes. */
  horasContratadas?: number | null;
  /** Si el contrato lo declara, manda sobre el derivado. */
  valorHora?: number | null;
  /** Horas del periodo que certifica el acta. */
  horasCertificadas?: number | null;
}

export interface ResultadoValor {
  valor: number;
  /**
   * Horas que le corresponden a un mes completo, para escribir en el acta
   * "120 de 160 horas". Sale de `horasContratadas ÷ meses`, y sólo para HORAS.
   */
  horasMensuales: number | null;
  /** true si se prorrateó: el acta debe decirlo, no ocultarlo. */
  proporcional: boolean;
  /** Avisos para quien revisa; nunca silenciar una división sin denominador. */
  advertencia: string | null;
}

/** Valor mensual del contrato. Si el plazo es 0 se evita dividir entre cero. */
export function valorMensual({ valorTotal, mesesContrato }: EntradaValor): number {
  if (mesesContrato <= 0) return valorTotal;
  return valorTotal / mesesContrato;
}

/**
 * Precio de una hora de contrato.
 *
 * Prefiere el `valorHora` declarado; si no, lo deriva de
 * `valorTotal ÷ horasContratadas`, que es exactamente la relación que el
 * propio contrato implica.
 */
export function valorHoraDe(e: EntradaValor): number | null {
  if (e.valorHora != null && e.valorHora > 0) return e.valorHora;
  if (e.horasContratadas != null && e.horasContratadas > 0) return e.valorTotal / e.horasContratadas;
  return null;
}

/** Horas que cubre un mes completo del contrato. */
export function horasMensualesDe(e: EntradaValor): number | null {
  if (e.horasContratadas == null || e.horasContratadas <= 0 || e.mesesContrato <= 0) return null;
  return e.horasContratadas / e.mesesContrato;
}

/**
 * Valor que certifica el acta de un periodo.
 *
 * Sólo `HORAS` prorratea; `CALENDARIO` y `CORTE` pagan el mes íntegro, que es
 * lo que la confusión entre bases suele romper.
 *
 * **Por horas es `horasCertificadas × valorHora`.** No
 * `horasCertificadas ÷ horasContratadas × valor mensual`: `horasContratadas` es
 * el total del contrato, así que esa división mezcla horas de un mes contra
 * horas de un año y devuelve la mitad de lo que se debe pagar. La regla que
 * además coincide con cómo el propio contrato está armado, porque
 * `valorHora × horasContratadas = valorTotal`.
 *
 * El resultado trae `proporcional` y `advertencia` porque un acta que paga
 * proporcional debe decirlo en el texto, y porque la falta de datos (horas sin
 * contratadas, o el mes completo certificado con cero horas) se prefiere avisar
 * en pantalla a imprimir un número indefendible.
 */
export function valorPeriodo(base: BasePeriodo, e: EntradaValor): ResultadoValor {
  const mensual = valorMensual(e);
  const horasMensuales = horasMensualesDe(e);

  if (base !== "HORAS") {
    return { valor: mensual, horasMensuales, proporcional: false, advertencia: null };
  }

  const certificadas = e.horasCertificadas ?? 0;
  const hora = valorHoraDe(e);

  if (hora === null) {
    return {
      valor: mensual,
      horasMensuales,
      proporcional: false,
      advertencia:
        "El contrato se certifica por horas pero no tiene horas contratadas ni valor por hora: " +
        "no se pudo prorratear y se reporta el valor mensual. Completa las horas contratadas antes de firmar.",
    };
  }

  if (certificadas <= 0) {
    return {
      valor: 0,
      horasMensuales,
      proporcional: true,
      advertencia: "Se certifican 0 horas de un contrato por horas: el valor a pagar es cero.",
    };
  }

  // Un mes no tiene más de ~168 horas hábiles. Certificar más horas de las que
  // el mes da es casi siempre un error de captura, y se paga de más.
  let advertencia: string | null = null;
  if (horasMensuales !== null && certificadas > horasMensuales) {
    advertencia =
      `Se certifican ${horasLegible(certificadas)} horas pero un mes del contrato son ` +
      `${horasLegible(horasMensuales)}: revisa antes de pagar, el acta excede la jornada contratada.`;
  }

  return { valor: certificadas * hora, horasMensuales, proporcional: true, advertencia };
}

/**
 * Meses de vigencia de un contrato.
 *
 * **No se divide por 30.4375.** Un contrato del 15 de enero al 31 de
 * diciembre son 350 días, y 350/30.4375 = 11.50 que redondea a 11: el valor
 * mensual salía inflado un onceavo y el acta certificaba un número que no
 * coincide con los doce meses que el contrato dice durar.
 *
 * Se cuentan los meses de calendario que el contrato **toca**, que es como los
 * escribe el formato del hospital. Un contrato que corre hasta el 14 de
 * febrero no toca febrero entero; uno que llega al 15 sí.
 */
export function mesesDeContrato(desde: Date, hasta: Date): number {
  const diff =
    (hasta.getUTCFullYear() - desde.getUTCFullYear()) * 12 +
    (hasta.getUTCMonth() - desde.getUTCMonth());
  const alcanza = hasta.getUTCDate() >= desde.getUTCDate() ? 1 : 0;
  return Math.max(1, diff + alcanza);
}
