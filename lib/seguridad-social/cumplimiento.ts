/**
 * Control del 40 % de seguridad social.
 *
 * Regla del contrato de prestación de servicios de la E.S.E.: el contratista
 * es responsable de sus aportes y debe acreditarlos, y el sustento equivale al
 * **40 % del valor de lo que cobra en cada periodo y, al finalizar, al 40 %
 * del valor total del contrato** (art. 244 de la Ley 1955 de 2019 y la
 * cláusula de seguridad social de estos contratos).
 *
 * El control existe porque éste es el punto donde el contrato de prestación de
 * servicios se parece a un contrato laboral encubierto. Si el contratista no
 * acredita sus aportes, la E.S.E. queda expuesta. Certificar el acta sin ese
 * sustento es firmar a ciegas.
 *
 * ## Lo que aquí se decide y por qué
 *
 * **Sólo cuenta lo `VERIFICADO`.** Una planilla `PENDIENTE` no prueba que
 * alguien pagó: prueba que alguien la subió. Contarla inflaría el
 * cumplimiento justo en el mes en que más falta revisar. Lo no verificado se
 * expone aparte, como `sinVerificar`, para que quien revisa vea que hay algo
 * en vuelo sin que eso se confunda con estar al día.
 *
 * **Son dos controles, no uno.** El mensual impide certificar un acta sin
 * sustento; el de cierre impide cerrar el contrato con la cuenta corrida. Un
 * contratista puede estar al día cada mes y aun así quedar debiendo al final
 * si hubo meses sin cobro y sin planilla, o al revés.
 *
 * ## Lo que estos chequeos NO son
 *
 * Son **estructurales**: formato de la planilla, coherencia interna de la
 * liquidación y aritmética del IBC contra la tarifa. No consultan PILA ni la
 * UAEFAC, porque no existe un servicio público que se pueda consultar desde la
 * red local del hospital sin internet. Verificar que el número de planilla
 * existe de verdad y que se pagó requiere un servicio externo; mientras eso no
 * se tenga, la honestidad es decir que aquí sólo se controla que el documento
 * cuente, no que sea verdadero.
 */

/** La regla, en un solo sitio. */
export const PORCENTAJE_SEGURIDAD_SOCIAL = 0.4;

export type EstadoAporte = "PENDIENTE" | "VERIFICADO" | "RECHAZADO";

/** Lo mínimo que el módulo necesita de un aporte para evaluarlo. */
export interface AporteResumen {
  periodo: string;
  planillaNumero: string;
  valorTotal: number;
  estado: EstadoAporte;
}

export interface EvaluacionCumplimiento {
  /** Lo que la regla exige en este checkpoint. */
  exigido: number;
  /** Lo acreditado: **sólo planillas verificadas**. */
  aportado: number;
  /** Subidas pero sin verificar. A la vista, pero no cuentan. */
  sinVerificar: number;
  /** Rechazadas: no cuentan y conviene averiguar por qué. */
  rechazado: number;
  /** `aportado - exigido`. Negativo = faltante. */
  diferencia: number;
  /** `aportado / exigido` en %. `null` cuando no hay nada exigible. */
  cobertura: number | null;
  cumple: boolean;
  /** Texto accionable para quien revisa. Nunca silenciar un faltante. */
  observacion: string | null;
}

const TOLERANCIA = 1; // pesos; el redondeo de la planilla no debe marcar descuadre

/** 40 % de `valor`. */
export function exigidoPorcentaje(valor: number, porcentaje = PORCENTAJE_SEGURIDAD_SOCIAL): number {
  if (!Number.isFinite(valor) || valor <= 0) return 0;
  return Math.round(valor * porcentaje);
}

/** Cuánto debe acreditar el contratista para sustentar **un periodo**. */
export function exigidoPeriodo(valorDelCobro: number): number {
  return exigidoPorcentaje(valorDelCobro);
}

/** Cuánto debe acreditar **al cierre del contrato**. */
export function exigidoContrato(valorTotalContrato: number): number {
  return exigidoPorcentaje(valorTotalContrato);
}

/** Sume sólo lo que efectivamente acredita, separando lo que no cuenta. */
export function desglosarAportes(aportes: AporteResumen[]) {
  const porEstado = (estado: EstadoAporte) =>
    aportes.filter((a) => a.estado === estado).reduce((s, a) => s + Number(a.valorTotal || 0), 0);

  return {
    aportado: porEstado("VERIFICADO"),
    sinVerificar: porEstado("PENDIENTE"),
    rechazado: porEstado("RECHAZADO"),
  };
}

/**
 * Evalúa el cumplimiento contra un monto exigido.
 *
 * `contexto` es para el texto: "del periodo de octubre" o "del contrato
 * OPS-2026-002". Un aviso sin contexto no sirve para actuar.
 */
export function evaluarCumplimiento(
  aportes: AporteResumen[],
  exigido: number,
  contexto = "",
  sufijo = "",
): EvaluacionCumplimiento {
  const { aportado, sinVerificar, rechazado } = desglosarAportes(aportes);
  const diferencia = aportado - exigido;
  const cumple = diferencia >= -TOLERANCIA;
  const donde = contexto ? ` ${contexto}` : "";
  const donde2 = sufijo ? ` ${sufijo}` : "";

  if (exigido <= 0) {
    return {
      exigido: 0,
      aportado,
      sinVerificar,
      rechazado,
      diferencia,
      cobertura: null,
      cumple: true,
      observacion: null,
    };
  }

  const cobertura = Math.round((aportado / exigido) * 100);
  let observacion: string | null = null;

  if (!cumple) {
    const faltante = Math.abs(diferencia);
    observacion =
      `Faltan ${formatear(faltante)} para completar el 40 % exigido${donde}${donde2}: ` +
      `se requieren ${formatear(exigido)} y sólo están verificadas ${formatear(aportado)} ` +
      `(${cobertura} % de cobertura).`;
    if (sinVerificar > 0) {
      observacion +=
        ` Hay ${formatear(sinVerificar)} en planillas sin verificar que podrían cubrir el faltante ` +
        `si se revisan y se aprueban.`;
    }
    if (rechazado > 0) {
      observacion +=
        ` Además hay ${formatear(rechazado)} rechazadas: averigua el motivo, porque no cuentan.`;
    }
  } else if (sinVerificar > 0) {
    observacion =
      `Cumple con ${formatear(aportado)} de los ${formatear(exigido)} exigidos${donde}${donde2}, ` +
      `pero quedan ${formatear(sinVerificar)} sin verificar: cierra la revisión antes del pago.`;
  } else if (rechazado > 0) {
    observacion =
      `Cumple${donde}${donde2}, con ${formatear(rechazado)} en planillas rechazadas que conviene ` +
      `revisar para que no se repitan.`;
  }

  return {
    exigido,
    aportado,
    sinVerificar,
    rechazado,
    diferencia,
    cobertura,
    cumple,
    observacion,
  };
}

/** Control del periodo: se usa antes de certificar un acta. */
export function evaluarPeriodo(
  aportes: AporteResumen[],
  valorDelCobro: number,
  etiquetaPeriodo = "",
): EvaluacionCumplimiento {
  return evaluarCumplimiento(
    aportes,
    exigidoPeriodo(valorDelCobro),
    etiquetaPeriodo ? `del periodo de ${etiquetaPeriodo}` : "del periodo",
  );
}

/** Control de cierre: se usa antes de firmar la liquidación final. */
export function evaluarCierreContrato(
  aportes: AporteResumen[],
  valorTotalContrato: number,
  numeroContrato = "",
): EvaluacionCumplimiento {
  return evaluarCumplimiento(
    aportes,
    exigidoContrato(valorTotalContrato),
    numeroContrato ? `del contrato ${numeroContrato}` : "del contrato",
    "al cierre",
  );
}

/* ------------------------------------------------------------------ */
/* Estructura de la planilla                                           */
/* ------------------------------------------------------------------ */

export interface FilaLiquidacion {
  tipo: string;
  entidad: string;
  dias: number | null;
  ibc: number | null;
  tarifa: number | null;
  valor: number;
}

export interface AporteParaValidar {
  periodo: string;
  periodoSalud: string | null;
  periodoPensionArl: string | null;
  planillaNumero: string;
  valorTotal: number;
  detalle: FilaLiquidacion[];
}

/**
 * Chequeos estructurales de una planilla.
 *
 * No dicen que el documento sea verdadero —eso necesita un servicio externo—,
 * sino que **cuenta bien**: que el número tiene forma de número de planilla,
 * que el detalle suma lo que se declara pagado y que el valor de cada riesgo
 * se explica por su IBC y su tarifa. Un documento que no pasa éstos chequeos
 * casi siempre está mal leído o mal capturado, y ése es el error que termina
 * pagándose dos veces.
 */
export function validarPlanilla(a: AporteParaValidar): string[] {
  const problemas: string[] = [];

  /* --- número de planilla --- */
  const limpio = a.planillaNumero.replace(/[\s.-]/g, "");
  if (!limpio) {
    problemas.push("La planilla no tiene número.");
  } else {
    if (!/^\d+$/.test(limpio)) {
      problemas.push(
        `El número de planilla «${a.planillaNumero}» contiene letras: los de PILA son numéricos. ` +
          `Revisa que se haya copiado completo.`,
      );
    } else if (limpio.length < 6) {
      problemas.push(
        `El número de planilla «${a.planillaNumero}» tiene ${limpio.length} dígitos y los de PILA ` +
          `son más largos. Parece truncado.`,
      );
    }
  }

  /* --- periodo --- */
  if (!esPeriodo(a.periodo)) {
    problemas.push(`El periodo «${a.periodo}» no tiene el formato AAAA-MM.`);
  }
  for (const [campo, valor] of [
    ["salud", a.periodoSalud],
    ["pensión/ARL", a.periodoPensionArl],
  ] as const) {
    if (!valor) continue;
    if (!esPeriodo(valor)) {
      problemas.push(`El periodo de ${campo} «${valor}» no tiene el formato AAAA-MM.`);
    } else if (a.periodo && Math.abs(mesesEntre(a.periodo, valor)) > 1) {
      problemas.push(
        `El periodo de ${campo} (${valor}) está a más de un mes del periodo que se soporta ` +
          `(${a.periodo}). Cada obligación se paga cuando le toca, pero conviene confirmar que ` +
          `no sea un error de captura.`,
      );
    }
  }

  /* --- el detalle debe sumar lo declarado --- */
  if (a.detalle.length === 0) {
    problemas.push("La planilla no trae liquidación por riesgo: no se puede revisar qué se pagó.");
  } else {
    const suma = a.detalle.reduce((s, f) => s + Number(f.valor || 0), 0);
    if (Math.abs(suma - Number(a.valorTotal || 0)) > TOLERANCIA) {
      problemas.push(
        `La liquidación suma ${formatear(suma)} pero se declara pagado ${formatear(a.valorTotal)}: ` +
          `diferencia de ${formatear(Math.abs(suma - Number(a.valorTotal || 0)))}.`,
      );
    }

    /* --- cada riesgo debe explicarse por su IBC y su tarifa --- */
    for (const f of a.detalle) {
      if (f.ibc == null || f.tarifa == null) continue;
      if (f.ibc <= 0) {
        problemas.push(`${f.tipo}: el IBC declarado es ${formatear(f.ibc)}; debe ser positivo.`);
        continue;
      }
      const esperado = (f.ibc * f.tarifa) / 100;
      if (Math.abs(esperado - Number(f.valor || 0)) > Math.max(TOLERANCIA, esperado * 0.01)) {
        problemas.push(
          `${f.tipo}: ${formatear(f.ibc)} de IBC al ${f.tarifa} % daría ${formatear(esperado)}, ` +
            `pero la planilla dice ${formatear(f.valor)}.`,
        );
      }
    }

    /* --- debe haber pensión y salud: son lo que cubre al contratista --- */
    const tipos = new Set(a.detalle.map((f) => f.tipo.toUpperCase()));
    for (const indispensable of ["PENSION", "SALUD"]) {
      if (!tipos.has(indispensable)) {
        problemas.push(`La liquidación no incluye ${indispensable.toLowerCase()}.`);
      }
    }
  }

  return problemas;
}

const esPeriodo = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

/** Meses entre dos periodos `AAAA-MM`. Negativo si `b` va antes. */
function mesesEntre(a: string, b: string): number {
  const [aa, ma] = a.split("-").map(Number);
  const [ab, mb] = b.split("-").map(Number);
  if (!Number.isFinite(aa) || !Number.isFinite(ab)) return 0;
  return (ab - aa) * 12 + (mb - ma);
}

/** 3200000 → "$ 3.200.000". Sólo para mensajes. */
const formatear = (v: number) =>
  `$ ${Math.round(v).toLocaleString("es-CO", { maximumFractionDigits: 0 })}`;
