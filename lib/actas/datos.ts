/**
 * Armado del acta de liquidación / certificación de cumplimiento.
 *
 * Reproduce la estructura de los `.xlsx` reales del hospital
 * (`CPS 338 ACTA FINAL ...`, `373_CERTIFICACION_OMAIDE.xlsx`):
 *
 *   1. Datos del contrato (encabezado clave/valor)
 *   2. Tabla de actividades: OBLIG. | DESCRIPCIÓN | EVIDENCIAS | AVANCE %
 *   3. Observaciones de la supervisión (incluye el listado de planillas)
 *   4. Balance financiero (VALOR | VALOR EJECUTADO | VALOR PAGADO)
 *   5. Registro presupuestal, rubro y valor a pagar
 *   6. Valor en letras
 *   7. Firmas
 *
 * Es una función pura sobre los datos de Prisma: no toca Prisma ni Excel,
 * de modo que sirve igual para el `.xlsx`, para el PDF y para la vista en
 * pantalla. Eso garantiza que los tres salgan idénticos.
 */

import { prisma } from "../data/prisma";
import { porcentajeDelPeriodo } from "../data/ejecucion";
import {
  evaluarCierreContrato,
  evaluarPeriodo,
  type EvaluacionCumplimiento,
} from "../seguridad-social/cumplimiento";
import {
  ETIQUETA_BASE,
  DESCRIPCION_BASE,
  etiquetaPeriodo,
  fechasPeriodo,
  horasMensualesDe,
  mesesDeContrato,
  valorPeriodo,
  type BasePeriodo,
} from "./periodo";

export interface FilaActividad {
  orden: number;
  descripcion: string;
  evidencia: string;
  avance: number;
}

export interface FilaBalance {
  detalle: string;
  valor: number | null;
  ejecutado: number | null;
  pagado: number | null;
}

export interface FilaPlanilla {
  planillaNumero: string;
  periodoSalud: string | null;
  periodoPensionArl: string | null;
  entidad: string;
  valor: number;
}

export interface FirmaActa {
  orden: number;
  nombre: string;
  cargo: string;
  firmado: boolean;
  fechaFirma: Date | null;
}

export interface PeriodoActa {
  /** De qué forma se midió. Sale de la cláusula de pago del contrato. */
  base: BasePeriodo;
  nombreBase: string;
  descripcionBase: string;
  desde: Date | null;
  hasta: Date | null;
  /** Texto listo para imprimir en el acta. */
  etiqueta: string;
  /** Sólo con base HORAS. */
  horasCertificadas: number | null;
  horasContratadas: number | null;
  /** true si el valor del periodo se prorrateó en vez de pagar mes completo. */
  proporcional: boolean;
  /**
   * Lo que la cláusula de pago dice que vale este periodo. Se expone para
   * contrastarlo contra lo que la cuenta de cobro pide: si no coinciden es un
   * descuadre que hay que resolver antes de firmar, no después de pagar.
   */
  valorEsperado: number;
  /** Aviso de quien revisa: nunca se paga proporcional en silencio. */
  advertencia: string | null;
}

export interface DatosActa {
  tipo: "LIQUIDACION" | "CERTIFICACION";
  /** Estado real del acta en la base: BORRADOR, GENERADA_IA, EN_REVISION, FIRMADA o ARCHIVADA. */
  estado: "BORRADOR" | "GENERADA_IA" | "EN_REVISION" | "FIRMADA" | "ARCHIVADA";
  numero: string;
  ciudad: string;
  fechaEmision: Date;

  contrato: {
    numero: string;
    objeto: string;
    contratante: string;
    nitContratante: string | null;
    contratista: string;
    documento: string;
    nitContratista: string | null;
    supervisor: string;
    fechaInicio: Date;
    fechaFin: Date;
    plazoInicialDias: number;
    diasSuspendidos: number;
    valorInicial: number;
    valorAdiciones: number;
    valorTotal: number;
    anticipo: number | null;
  };

  presupuesto: {
    cdp: string | null;
    rp: string | null;
    rubro: string | null;
  };

  /**
   * Perodo que certifica el acta, con su base.
   *
   * `etiqueta` ya viene escrita para imprimir y vara con la base, porque lo
   * que se certifica tambin vara: un acta por horas debe decir las horas y no
   * disimularlas con fechas de calendario.
   */
  periodo: PeriodoActa | null;
  porcentajeEjecucion: number;
  actividades: FilaActividad[];
  observaciones: string[];
  planillas: FilaPlanilla[];
  balance: {
    filas: FilaBalance[];
    valorContrato: number;
    totalEjecutado: number;
    totalPagado: number;
    saldoPorEjecutar: number;
    cuadra: boolean;
  };
  valorAPagar: number;
  valorLetras: string;
  /**
   * Control del 40 % de seguridad social **del periodo** que certifica éste
   * acta. Es lo que decide si se puede firmar: el contratista debe acreditar
   * el 40 % de lo que cobra, y sin eso la E.S.E. queda expuesta.
   *
   * `null` sólo cuando no hay cobro contra el cual exigir.
   */
  seguridadSocial: EvaluacionCumplimiento | null;
  /**
   * Control del 40 % **al cierre del contrato**. No es lo mismo que el del
   * periodo: se puede estar al día cada mes y aun así cerrar debiendo, si
   * hubo meses sin cobro y sin planilla.
   */
  seguridadSocialCierre: EvaluacionCumplimiento;
  baseLegal: string;
  firmas: FirmaActa[];
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/**
 * Formatea una fecha **sólo fecha** (`@db.Date` de MariaDB).
 *
 * Prisma devuelve esas fechas como `Date` en medianoche UTC. Si se formatean
 * con `toLocaleDateString` desde una zona como la de Colombia (UTC-5), el
 * resultado se corre un día hacia atrás: el 15 de enero salía impreso como
 * 14 de enero, que en un acta es un error legal. Por eso se leen las
 * componentes UTC y no las locales.
 */
const fechaLarga = (d: Date) => `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;

/** '2026-09' → 'septiembre de 2026', para escribir el periodo en texto. */
const periodoALetras = (periodo: string | null): string => {
  if (!periodo) return "";
  const [anio, mes] = periodo.split("-");
  const i = Number(mes) - 1;
  if (!Number.isFinite(i) || i < 0 || i > 11) return periodo;
  return `${MESES[i]} de ${anio}`;
};

/** Igual que `fechaLarga`, con el día en dos dígitos: '31/08/2026'. */
const fechaCorta = (d: Date) =>
  `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;

/**
 * Combina las fechas firmadas con la cláusula de pago del contrato.
 *
 * El valor **no** se calcula acá para sustituir al de la cuenta de cobro: la
 * certificación ya trae su `valorEjecutado` y ese es el que manda en el
 * balance. Lo que se calcula es el `valorEsperado`, para poder contrastar los
 * dos y detectar un descuadre antes de que se firme.
 */
function armarPeriodo(
  base: BasePeriodo,
  desde: Date,
  hasta: Date,
  c: {
    valorTotal: unknown;
    fechaInicio: Date;
    fechaFin: Date;
    horasContratadas: unknown;
    valorHora: unknown;
  },
  informe: { horasCertificadas: unknown },
): PeriodoActa {
  const horasContratadas = c.horasContratadas == null ? null : Number(c.horasContratadas);
  const horasCertificadas =
    informe.horasCertificadas == null ? null : Number(informe.horasCertificadas);

  const entrada = {
    valorTotal: Number(c.valorTotal),
    mesesContrato: mesesDeContrato(c.fechaInicio, c.fechaFin),
    horasContratadas,
    valorHora: c.valorHora == null ? null : Number(c.valorHora),
    horasCertificadas,
  };
  const valor = valorPeriodo(base, entrada);

  return {
    base,
    nombreBase: ETIQUETA_BASE[base],
    descripcionBase: DESCRIPCION_BASE[base],
    desde,
    hasta,
    etiqueta: etiquetaPeriodo(base, desde, hasta, {
      certificadas: horasCertificadas ?? 0,
      horasMensuales: horasMensualesDe(entrada),
    }),
    horasCertificadas,
    horasContratadas,
    proporcional: valor.proporcional,
    valorEsperado: Math.round(valor.valor),
    advertencia: valor.advertencia,
  };
}

/** Entidades legales que la supervisión cita en cada acta. */
export const BASE_LEGAL =
  "Contrato de prestación de servicios profesional y de apoyo a la gestión previsto en el " +
  "numeral 3 del artículo 32 de la Ley 80 de 1993: no genera vinculación laboral ni " +
  "prestaciones sociales. La seguridad social se acredita conforme al artículo 244 de la " +
  "Ley 1955 de 2019. Se expide en cumplimiento del artículo 37 del Acuerdo 004 del 18 de " +
  "julio de 2022, Manual de Contratación de la E.S.E. Hospital Local de Tauramena.";

/* ------------------------------------------------------------------ */
/* Valor en letras — requisito legal de los documentos de pago         */
/* ------------------------------------------------------------------ */

const UNIDADES = [
  "", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
  "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis",
  "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno",
  "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis",
  "veintisiete", "veintiocho", "veintinueve",
];

const DECENAS = [
  "", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta",
  "setenta", "ochenta", "noventa",
];

const CENTENAS = [
  "", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos",
  "seiscientos", "setecientos", "ochocientos", "novecientos",
];

function numeroALetrasCientos(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cien";
  const c = Math.floor(n / 100);
  const resto = n % 100;
  const partes: string[] = [];
  if (c > 0) partes.push(CENTENAS[c]);
  if (resto > 0) {
    if (resto < 30) partes.push(UNIDADES[resto]);
    else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      partes.push(DECENAS[d] + (u > 0 ? ` y ${UNIDADES[u]}` : ""));
    }
  }
  return partes.join(" ");
}

/** Convierte un entero COP a letras: 8_000_000 → 'OCHO MILLONES DE PESOS'. */
export function valorEnLetras(valor: number): string {
  const n = Math.round(Math.abs(valor));
  // El caso singular lleva artículo y sustantivo en singular: "UN PESO".
  if (n === 0) return "CERO PESOS M/CTE";
  if (n === 1) return "UN PESO M/CTE";

  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const centenas = n % 1000;

  const partes: string[] = [];
  if (millones > 0) {
    // 1.000.000 en español es "un millón", no "uno millón".
    partes.push(millones === 1 ? "UN MILLÓN" : `${numeroALetrasCientos(millones).toUpperCase()} MILLONES`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? "MIL" : `${numeroALetrasCientos(miles).toUpperCase()} MIL`);
  }
  if (centenas > 0) partes.push(numeroALetrasCientos(centenas).toUpperCase());

  return `${partes.join(" ")} PESOS M/CTE`;
}

/* ------------------------------------------------------------------ */
/* Consulta y armado                                                    */
/* ------------------------------------------------------------------ */

export async function cargarDatosActa(
  actaId: number,
  ciudad = "TAURAMENA",
): Promise<DatosActa | null> {
  const a = await prisma.acta.findUnique({
    where: { id: actaId },
    include: {
      firmas: { orderBy: { orden: "asc" } },
      cuentaCobro: {
        include: {
          informe: true,
          contrato: {
            include: {
              contratista: true,
              supervisor: { select: { nombres: true, apellidos: true } },
              eventos: { orderBy: { fecha: "asc" } },
              actividades: {
                orderBy: { orden: "asc" },
                include: {
                  soportes: {
                    select: { descripcion: true, iaValidado: true, archivoUrl: true },
                  },
                  detalleCobro: { select: { valor: true, ejecutado: true } },
                },
              },
              informes: { orderBy: { creadoEn: "asc" } },
            },
          },
        },
      },
    },
  });

  if (!a) return null;

  const c = a.cuentaCobro.contrato;
  const info = a.cuentaCobro.informe;

  /* --- eventos: plazo y adiciones --- */
  const diasSuspendidos = c.eventos
    .filter((e) => e.tipo === "SUSPENSION")
    .reduce((s, e) => s + (e.dias ?? 0), 0);

  const valorAdiciones = c.eventos
    .filter((e) => e.tipo === "ADICION")
    .reduce((s, e) => s + Number(e.valor ?? 0), 0);

  const plazoInicialDias = Math.round(
    (c.fechaFin.getTime() - c.fechaInicio.getTime()) / 86_400_000,
  );

  /* --- balance financiero: cada certificación del contrato --- */
  const certificaciones = c.informes.map((i) => ({
    detalle: `CERTIFICACIÓN No. ${i.numero.split("-").pop()}   ${
      i.fechaDesde && i.fechaHasta
        ? `${fechaCorta(i.fechaDesde)} A ${fechaCorta(i.fechaHasta)}`
        : i.periodo
    }`,
    valor: null,
    ejecutado: Number(i.valorEjecutado ?? 0),
    pagado: Number(i.valorPagado ?? 0),
  }));

  const totalEjecutado = certificaciones.reduce((s, x) => s + (x.ejecutado ?? 0), 0);
  const totalPagado = certificaciones.reduce((s, x) => s + (x.pagado ?? 0), 0);
  const valorContrato = Number(c.valorTotal);
  const saldoPorEjecutar = valorContrato - totalEjecutado;

  const filasBalance: FilaBalance[] = [
    { detalle: "VALOR DEL CONTRATO", valor: valorContrato, ejecutado: null, pagado: null },
    ...certificaciones,
    {
      detalle: "SALDO POR EJECUTAR",
      valor: null,
      ejecutado: saldoPorEjecutar,
      pagado: valorContrato - totalPagado,
    },
  ];

  /* --- actividades con su evidencia --- */
  const actividades: FilaActividad[] = c.actividades.map((act) => {
    const evidencias = act.soportes
      .map((s) => s.descripcion ?? s.archivoUrl.split("/").pop() ?? "")
      .filter(Boolean);
    const cobrado = act.detalleCobro.some((d) => d.ejecutado);
    return {
      orden: act.orden,
      descripcion: act.descripcion,
      evidencia: evidencias.length
        ? `Ver anexo: ${evidencias.join("; ")}`
        : "Sin anexo cargado",
      avance: cobrado ? Number(act.peso) : 0,
    };
  });

  /* --- planillas de seguridad social del periodo --- */
  const aportes = await prisma.aporteSeguridadSocial.findMany({
    where: { contratistaId: c.contratistaId },
    include: { detalle: true },
    orderBy: { periodo: "asc" },
  });

  const planillas: FilaPlanilla[] = aportes.map((ap) => ({
    planillaNumero: ap.planillaNumero,
    periodoSalud: ap.periodoSalud,
    periodoPensionArl: ap.periodoPensionArl,
    entidad: ap.plataforma === "APORTES_EN_LINEA" ? "Aportes en Línea" : ap.plataforma,
    valor: Number(ap.valorTotal),
  }));

  const observaciones: string[] = [];
  if (planillas.length) {
    observaciones.push(
      `Se allega planilla de seguridad social ${planillas
        .map(
          (p) =>
            `No. ${p.planillaNumero}` +
            (p.periodoSalud ? ` del mes de ${periodoALetras(p.periodoSalud)}` : ""),
        )
        .join(", ")}, validada por disposición del artículo 244 de la Ley 1955 de 2019.`,
    );
  }
  if (a.observacionesSupervisor) observaciones.push(a.observacionesSupervisor);

  const nombreContratista = `${c.contratista.nombres} ${c.contratista.apellidos}`.trim();
  const valorAPagar = Number(a.valorPagado ?? a.cuentaCobro.valorCalculado);

  // El porcentaje es el avance económico del periodo, no el acumulado del
  // contrato: se compara el valor del acta contra el valor mensual pactado.
  // Así coincide con lo que se certifica y con lo que muestra la cuenta.
  const porcentajeEjecutado = porcentajeDelPeriodo(
    valorAPagar,
    valorContrato,
    c.fechaInicio,
    c.fechaFin,
  );

  /* --- periodo: fechas, base y horas --- */
  // El supervisor muchas veces sólo marca el mes ('2024-10'); las fechas exactas
  // salen de la cláusula de pago del contrato. Sin eso, un acta por corte
  // quedaba impreso sin periodo en vez de con el corte del 10 al 9.
  const basePeriodo = c.basePeriodo as BasePeriodo;
  const mesRef = info.periodo?.trim() || null;
  let periodo: PeriodoActa | null = null;

  if (info.fechaDesde && info.fechaHasta) {
    periodo = armarPeriodo(basePeriodo, info.fechaDesde, info.fechaHasta, c, info);
  } else if (mesRef) {
    const m = mesRef.match(/^(\d{4})-(\d{2})$/);
    if (m) {
      const f = fechasPeriodo(basePeriodo, Number(m[1]), Number(m[2]));
      periodo = armarPeriodo(basePeriodo, f.desde, f.hasta, c, info);
    }
  }

  // Un acta que paga proporcional debe decirlo. Imprimir "valor del periodo"
  // sin explicar que se prorrateó es lo que termina en discusión de pago.
  if (periodo?.proporcional) {
    observaciones.unshift(
      `El presente acta certifica por cumplimiento de horas, conforme a la cláusula de pago ` +
        `del contrato. Se liquida de forma proporcional a las horas cumplidas.`,
    );
  }
  if (periodo?.advertencia) observaciones.unshift(periodo.advertencia);

  /* --- control del 40 % de seguridad social --- */
  // Dos controles, porque son dos riesgos distintos: el del periodo evita
  // certificar un acta sin sustento; el de cierre evita cerrar el contrato
  // con la cuenta corrida. Se pueden cumplir uno y fallar el otro.
  const aportesPeriodo = aportes
    .filter((ap) => !info.periodo || ap.periodo === info.periodo)
    .map((ap) => ({
      periodo: ap.periodo,
      planillaNumero: ap.planillaNumero,
      valorTotal: Number(ap.valorTotal),
      estado: ap.estado as "PENDIENTE" | "VERIFICADO" | "RECHAZADO",
    }));

  const seguridadSocial = evaluarPeriodo(
    aportesPeriodo,
    valorAPagar,
    mesRef ? periodoALetras(mesRef) : "",
  );

  const seguridadSocialCierre = evaluarCierreContrato(
    aportes.map((ap) => ({
      periodo: ap.periodo,
      planillaNumero: ap.planillaNumero,
      valorTotal: Number(ap.valorTotal),
      estado: ap.estado as "PENDIENTE" | "VERIFICADO" | "RECHAZADO",
    })),
    valorContrato,
    c.numero,
  );

  // Un acta sin el sustento del 40 % no debe firmarse, y el acta lo dice en
  // el mismo texto que se imprime: no en una alerta que se puede perder.
  if (seguridadSocial.observacion) observaciones.unshift(seguridadSocial.observacion);

  return {
    tipo: a.estado === "FIRMADA" && saldoPorEjecutar === 0 ? "LIQUIDACION" : "CERTIFICACION",
    estado: a.estado,
    numero: a.numero,
    ciudad,
    fechaEmision: a.creadoEn,
    contrato: {
      numero: c.numero,
      objeto: c.objeto,
      contratante: "E.S.E. HOSPITAL LOCAL DE TAURAMENA",
      nitContratante: c.nitContratante,
      contratista: nombreContratista,
      documento: c.contratista.documento,
      nitContratista: null,
      supervisor: c.supervisor
        ? `${c.supervisor.nombres} ${c.supervisor.apellidos}`
        : "Sin asignar",
      fechaInicio: c.fechaInicio,
      fechaFin: c.fechaFin,
      plazoInicialDias,
      diasSuspendidos,
      valorInicial: valorContrato - valorAdiciones,
      valorAdiciones,
      valorTotal: valorContrato,
      anticipo: c.valorAnticipo ? Number(c.valorAnticipo) : null,
    },
    presupuesto: { cdp: c.cdp, rp: c.rp, rubro: c.rubro },
    periodo,
    porcentajeEjecucion: porcentajeEjecutado,
    actividades,
    observaciones,
    planillas,
    balance: {
      filas: filasBalance,
      valorContrato,
      totalEjecutado,
      totalPagado,
      saldoPorEjecutar,
      cuadra: valorContrato === totalEjecutado + saldoPorEjecutar,
    },
    valorAPagar,
    valorLetras: a.valorLetras ?? valorEnLetras(valorAPagar),
    seguridadSocial,
    seguridadSocialCierre,
    baseLegal: a.baseLegal ?? BASE_LEGAL,
    firmas: a.firmas.map((f) => ({
      orden: f.orden,
      nombre: f.nombre,
      cargo: f.cargo,
      firmado: f.firmado,
      fechaFirma: f.fechaFirma,
    })),
  };
}

export { fechaLarga, fechaCorta };
