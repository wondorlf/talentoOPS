/**
 * Repositorio de datos — semilla en memoria.
 *
 * TODA la UI consume estos métodos; ninguna pantalla importa datos inline.
 * Para pasar a MariaDB basta con reimplementar el cuerpo de cada función
 * (Prisma) sin tocar un solo componente. Ver `docs/ARQUITECTURA.md`.
 */

import type {
  Acta,
  Alerta,
  Contratista,
  Contrato,
  CuentaCobro,
  DocumentoCheck,
  Informe,
  Kpi,
  Radicacion,
} from "./tipos";

/** Simula latencia de red para que los estados de carga sean reales. */
const latencia = (ms = 450) => new Promise((r) => setTimeout(r, ms));

const hoy = new Date();
const enDias = (d: number) => {
  const x = new Date(hoy);
  x.setDate(x.getDate() + d);
  return x.toISOString().slice(0, 10);
};

const haceDias = (d: number) => enDias(-d);

/* ------------------------------------------------------------------ */
/* Contratistas                                                        */
/* ------------------------------------------------------------------ */

const contratistas: Contratista[] = [
  { id: "c1", nombres: "Ana María", apellidos: "Ríos Delgado", documento: "1023456789", profesion: "Médico General", especialidad: "Medicina Interna", tipoPersonal: "MEDICO", email: "ana.rios@tauramena-hosp.co", estado: "APROBADO", completitud: 100, documentosFaltantes: 0, documentosVencidos: 0, creadoEn: haceDias(142) },
  { id: "c2", nombres: "Carlos Andrés", apellidos: "Mejía Otálora", documento: "80123456", profesion: "Enfermera Auxiliar", tipoPersonal: "ASISTENCIAL", email: "c.mejia@tauramena-hosp.co", estado: "EN_VERIFICACION", completitud: 72, documentosFaltantes: 2, documentosVencidos: 1, creadoEn: haceDias(21) },
  { id: "c3", nombres: "Luisa Fernanda", apellidos: "Castaño Vera", documento: "1098765432", profesion: "Abogada", tipoPersonal: "ADMINISTRATIVO", email: "l.castano@tauramena-hosp.co", estado: "APROBADO", completitud: 100, documentosFaltantes: 0, documentosVencidos: 1, creadoEn: haceDias(310) },
  { id: "c4", nombres: "Jorge Eliécer", apellidos: "Pantoja Ruiz", documento: "71234567", profesion: "Médico Cirujano", especialidad: "Pediatría", tipoPersonal: "MEDICO", email: "j.pantoja@tauramena-hosp.co", estado: "APROBADO", completitud: 94, documentosFaltantes: 1, documentosVencidos: 0, creadoEn: haceDias(88) },
  { id: "c5", nombres: "Marta Lucía", apellidos: "Hernández Soto", documento: "45678912", profesion: "Técnica en Enfermería", tipoPersonal: "ASISTENCIAL", email: "m.hernandez@tauramena-hosp.co", estado: "APROBADO", completitud: 100, documentosFaltantes: 0, documentosVencidos: 0, creadoEn: haceDias(204) },
  { id: "c6", nombres: "Óscar Mauricio", apellidos: "Beltrán León", documento: "98765432", profesion: "Contador Público", tipoPersonal: "ADMINISTRATIVO", email: "o.beltran@tauramena-hosp.co", estado: "EN_VERIFICACION", completitud: 45, documentosFaltantes: 4, documentosVencidos: 0, creadoEn: haceDias(9) },
  { id: "c7", nombres: "Diana Carolina", apellidos: "Vargas Peña", documento: "1145678903", profesion: "Médica General", especialidad: "Ginecología", tipoPersonal: "MEDICO", email: "d.vargas@tauramena-hosp.co", estado: "RECHAZADO", completitud: 60, documentosFaltantes: 3, documentosVencidos: 1, creadoEn: haceDias(34) },
  { id: "c8", nombres: "Wilson Albeiro", apellidos: "Quintero Díaz", documento: "72345678", profesion: "Auxiliar de Enfermería", tipoPersonal: "ASISTENCIAL", email: "w.quintero@tauramena-hosp.co", estado: "APROBADO", completitud: 88, documentosFaltantes: 1, documentosVencidos: 0, creadoEn: haceDias(61) },
];

export async function listarContratistas(): Promise<Contratista[]> {
  await latencia();
  return [...contratistas];
}

export async function obtenerContratista(id: string): Promise<Contratista | undefined> {
  await latencia(250);
  return contratistas.find((c) => c.id === id);
}

/* ------------------------------------------------------------------ */
/* Contratos                                                           */
/* ------------------------------------------------------------------ */

const contratos: Contrato[] = [
  { id: "k1", numero: "OPS-2026-014", contratistaId: "c1", contratista: "Ana María Ríos Delgado", tipoPersonal: "MEDICO", modalidad: "ACTIVIDADES", estado: "EN_EJECUCION", dependencia: "Urgencias", supervisor: "Dr. Felipe Gómez", valorMensual: 5_850_000, valorTotal: 70_200_000, inicio: "2026-01-15", fin: "2026-12-31", ejecucion: 72, actividadesTotal: 25, actividadesValidadas: 18 },
  { id: "k2", numero: "OPS-2026-021", contratistaId: "c4", contratista: "Jorge Eliécer Pantoja Ruiz", tipoPersonal: "MEDICO", modalidad: "HORAS", estado: "EN_EJECUCION", dependencia: "Pediatría", supervisor: "Dra. Carolina Núñez", valorMensual: 6_400_000, valorTotal: 76_800_000, inicio: "2026-02-01", fin: "2026-12-31", ejecucion: 61, actividadesTotal: 0, actividadesValidadas: 0 },
  { id: "k3", numero: "OPS-2026-033", contratistaId: "c2", contratista: "Carlos Andrés Mejía Otálora", tipoPersonal: "ASISTENCIAL", modalidad: "MONTO_FIJO", estado: "EN_EJECUCION", dependencia: "Hospitalización", supervisor: "Enf. Sandra Riaño", valorMensual: 2_900_000, valorTotal: 34_800_000, inicio: "2026-03-10", fin: "2026-12-31", ejecucion: 54, actividadesTotal: 12, actividadesValidadas: 7 },
  { id: "k4", numero: "OPS-2026-047", contratistaId: "c3", contratista: "Luisa Fernanda Castaño Vera", tipoPersonal: "ADMINISTRATIVO", modalidad: "MONTO_FIJO", estado: "EN_EJECUCION", dependencia: "Jurídica", supervisor: "Jorge Anaya", valorMensual: 3_600_000, valorTotal: 43_200_000, inicio: "2026-04-01", fin: "2026-12-31", ejecucion: 66, actividadesTotal: 0, actividadesValidadas: 0 },
  { id: "k5", numero: "OPS-2026-052", contratistaId: "c5", contratista: "Marta Lucía Hernández Soto", tipoPersonal: "ASISTENCIAL", modalidad: "HORAS", estado: "EN_EJECUCION", dependencia: "Consulta Externa", supervisor: "Enf. Sandra Riaño", valorMensual: 2_750_000, valorTotal: 33_000_000, inicio: "2026-05-02", fin: "2026-12-31", ejecucion: 43, actividadesTotal: 0, actividadesValidadas: 0 },
  { id: "k6", numero: "OPS-2026-058", contratistaId: "c8", contratista: "Wilson Albeiro Quintero Díaz", tipoPersonal: "ASISTENCIAL", modalidad: "ACTIVIDADES", estado: "EN_PREPARACION", dependencia: "Cirugía", supervisor: "Dr. Felipe Gómez", valorMensual: 2_600_000, valorTotal: 31_200_000, inicio: "2026-11-01", fin: "2027-10-31", ejecucion: 0, actividadesTotal: 10, actividadesValidadas: 0 },
  { id: "k7", numero: "OPS-2025-119", contratistaId: "c3", contratista: "Luisa Fernanda Castaño Vera", tipoPersonal: "ADMINISTRATIVO", modalidad: "MONTO_FIJO", estado: "LIQUIDADO", dependencia: "Talento Humano", supervisor: "Jorge Anaya", valorMensual: 3_400_000, valorTotal: 40_800_000, inicio: "2025-01-01", fin: "2025-12-31", ejecucion: 100, actividadesTotal: 0, actividadesValidadas: 0 },
];

export async function listarContratos(): Promise<Contrato[]> {
  await latencia();
  return [...contratos];
}

/* ------------------------------------------------------------------ */
/* Radicaciones + checklist IA                                         */
/* ------------------------------------------------------------------ */

const baseMedico = (): DocumentoCheck[] => [
  { id: "d1", orden: 1, nombre: "Hoja de vida", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 97 },
  { id: "d2", orden: 2, nombre: "Cédula de ciudadanía", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 99 },
  { id: "d3", orden: 3, nombre: "Título de médico", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 95 },
  { id: "d4", orden: 4, nombre: "Registro único RETHUS", requerido: true, requiereVencimiento: true, estado: "VALIDADO", vencimiento: enDias(184), confianza: 96 },
  { id: "d5", orden: 5, nombre: "Tarjeta profesional / resolución", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 93 },
  { id: "d6", orden: 6, nombre: "Certificado de afiliación EPS", requerido: true, requiereVencimiento: true, estado: "VALIDADO", vencimiento: enDias(62), confianza: 91 },
  { id: "d7", orden: 7, nombre: "Certificado ARL vigente", requerido: true, requiereVencimiento: true, estado: "VENCIDO", vencimiento: haceDias(12), confianza: 88 },
  { id: "d8", orden: 8, nombre: "Póliza de responsabilidad civil", requerido: true, requiereVencimiento: true, estado: "VALIDADO", vencimiento: enDias(21), confianza: 90 },
  { id: "d9", orden: 9, nombre: "Certificados de experiencia", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 86 },
  { id: "d10", orden: 10, nombre: "Certificado de aseguramiento (Fondo)", requerido: true, requiereVencimiento: true, estado: "VALIDADO", vencimiento: enDias(120), confianza: 94 },
  { id: "d11", orden: 11, nombre: "Diploma de especialidad (si aplica)", requerido: false, requiereVencimiento: false, estado: "PENDIENTE", confianza: 74 },
  { id: "d12", orden: 12, nombre: "Certificado de curso de soporte vital", requerido: false, requiereVencimiento: true, estado: "PENDIENTE" },
];

const radicaciones: Radicacion[] = [
  {
    id: "r1", radicado: "RAD-2026-0417", contratistaId: "c2", contratista: "Carlos Andrés Mejía Otálora",
    tipoPersonal: "ASISTENCIAL", estado: "CON_FALTANTES", fecha: haceDias(3), documentosDetectados: 7,
    confianzaPromedio: 91, faltantes: 2, vencidos: 1,
    documentos: [
      { id: "a1", orden: 1, nombre: "Hoja de vida", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 98 },
      { id: "a2", orden: 2, nombre: "Cédula de ciudadanía", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 99 },
      { id: "a3", orden: 3, nombre: "Diploma técnico o auxiliar", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 94 },
      { id: "a4", orden: 4, nombre: "Certificado de afiliación EPS", requerido: true, requiereVencimiento: true, estado: "VALIDADO", vencimiento: enDias(95), confianza: 92 },
      { id: "a5", orden: 5, nombre: "Certificado ARL vigente", requerido: true, requiereVencimiento: true, estado: "VENCIDO", vencimiento: haceDias(6), confianza: 89 },
      { id: "a6", orden: 6, nombre: "Certificado de seguridad social", requerido: true, requiereVencimiento: true, estado: "PENDIENTE" },
      { id: "a7", orden: 7, nombre: "Curso de bioseguridad", requerido: true, requiereVencimiento: true, estado: "PENDIENTE" },
      { id: "a8", orden: 8, nombre: "Certificado de vacunación", requerido: false, requiereVencimiento: false, estado: "VALIDADO", confianza: 96 },
    ],
  },
  {
    id: "r2", radicado: "RAD-2026-0418", contratistaId: "c6", contratista: "Óscar Mauricio Beltrán León",
    tipoPersonal: "ADMINISTRATIVO", estado: "EN_ANALISIS_IA", fecha: haceDias(1), documentosDetectados: 4,
    confianzaPromedio: 87, faltantes: 4, vencidos: 0,
    documentos: [
      { id: "b1", orden: 1, nombre: "Hoja de vida", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 96 },
      { id: "b2", orden: 2, nombre: "Cédula de ciudadanía", requerido: true, requiereVencimiento: false, estado: "VALIDADO", confianza: 98 },
      { id: "b3", orden: 3, nombre: "Título de contador", requerido: true, requiereVencimiento: false, estado: "ILEGIBLE", confianza: 41 },
      { id: "b4", orden: 4, nombre: "Tarjeta profesional", requerido: true, requiereVencimiento: false, estado: "PENDIENTE" },
      { id: "b5", orden: 5, nombre: "Certificado ARL vigente", requerido: true, requiereVencimiento: true, estado: "PENDIENTE" },
      { id: "b6", orden: 6, nombre: "Póliza de responsabilidad civil", requerido: true, requiereVencimiento: true, estado: "PENDIENTE" },
    ],
  },
  {
    id: "r3", radicado: "RAD-2026-0412", contratistaId: "c4", contratista: "Jorge Eliécer Pantoja Ruiz",
    tipoPersonal: "MEDICO", estado: "COMPLETA", fecha: haceDias(6), documentosDetectados: 11,
    confianzaPromedio: 94, faltantes: 0, vencidos: 0,
    documentos: baseMedico().map((d) => ({ ...d, estado: "VALIDADO" as const, vencimiento: d.requiereVencimiento ? enDias(150) : undefined })),
  },
  {
    id: "r4", radicado: "RAD-2026-0419", contratistaId: "c7", contratista: "Diana Carolina Vargas Peña",
    tipoPersonal: "MEDICO", estado: "DEVUELTA", fecha: haceDias(8), documentosDetectados: 6,
    confianzaPromedio: 79, faltantes: 3, vencidos: 1, documentos: baseMedico(),
  },
];

export async function listarRadicaciones(): Promise<Radicacion[]> {
  await latencia();
  return [...radicaciones];
}

export async function obtenerRadicacion(id: string): Promise<Radicacion | undefined> {
  await latencia(300);
  return radicaciones.find((r) => r.id === id);
}

/* ------------------------------------------------------------------ */
/* Informes, cobros y actas                                             */
/* ------------------------------------------------------------------ */

const informes: Informe[] = [
  { id: "i1", numero: "INF-2026-09-014", contrato: "OPS-2026-014", contratista: "Ana María Ríos Delgado", periodo: "Septiembre 2026", estado: "EN_REVISION", soportes: 8, ejecucion: 72, valor: 5_850_000, fecha: haceDias(4) },
  { id: "i2", numero: "INF-2026-09-021", contrato: "OPS-2026-021", contratista: "Jorge Eliécer Pantoja Ruiz", periodo: "Septiembre 2026", estado: "VALIDADO", soportes: 14, ejecucion: 61, valor: 6_120_000, fecha: haceDias(6) },
  { id: "i3", numero: "INF-2026-09-033", contrato: "OPS-2026-033", contratista: "Carlos Andrés Mejía Otálora", periodo: "Septiembre 2026", estado: "EN_REVISION", soportes: 5, ejecucion: 54, valor: 2_900_000, fecha: haceDias(5) },
  { id: "i4", numero: "INF-2026-09-047", contrato: "OPS-2026-047", contratista: "Luisa Fernanda Castaño Vera", periodo: "Septiembre 2026", estado: "RECHAZADO", soportes: 2, ejecucion: 66, valor: 3_600_000, fecha: haceDias(9) },
  { id: "i5", numero: "INF-2026-10-014", contrato: "OPS-2026-014", contratista: "Ana María Ríos Delgado", periodo: "Octubre 2026", estado: "BORRADOR", soportes: 3, ejecucion: 78, valor: 5_850_000, fecha: haceDias(1) },
  { id: "i6", numero: "INF-2026-10-052", contrato: "OPS-2026-052", contratista: "Marta Lucía Hernández Soto", periodo: "Octubre 2026", estado: "EN_REVISION", soportes: 9, ejecucion: 43, valor: 2_750_000, fecha: haceDias(2) },
];

export async function listarInformes(): Promise<Informe[]> {
  await latencia();
  return [...informes];
}

const cuentas: CuentaCobro[] = [
  { id: "cc1", numero: "CC-2026-0091", tipo: "PARCIAL", contrato: "OPS-2026-014", contratista: "Ana María Ríos Delgado", periodo: "Septiembre 2026", valor: 5_850_000, estado: "EN_VALIDACION", fecha: haceDias(3), ejecucion: 72 },
  { id: "cc2", numero: "CC-2026-0092", tipo: "PARCIAL", contrato: "OPS-2026-021", contratista: "Jorge Eliécer Pantoja Ruiz", periodo: "Septiembre 2026", valor: 6_120_000, estado: "PAGADA", fecha: haceDias(6), ejecucion: 61 },
  { id: "cc3", numero: "CC-2026-0093", tipo: "PARCIAL", contrato: "OPS-2026-033", contratista: "Carlos Andrés Mejía Otálora", periodo: "Septiembre 2026", valor: 2_900_000, estado: "RADICADA", fecha: haceDias(5), ejecucion: 54 },
  { id: "cc4", numero: "CC-2026-0094", tipo: "PARCIAL", contrato: "OPS-2026-047", contratista: "Luisa Fernanda Castaño Vera", periodo: "Septiembre 2026", valor: 3_600_000, estado: "GLOSADA", fecha: haceDias(8), ejecucion: 66 },
  { id: "cc5", numero: "CC-2026-0095", tipo: "PARCIAL", contrato: "OPS-2026-052", contratista: "Marta Lucía Hernández Soto", periodo: "Septiembre 2026", valor: 2_750_000, estado: "BORRADOR", fecha: haceDias(1), ejecucion: 43 },
];

export async function listarCuentas(): Promise<CuentaCobro[]> {
  await latencia();
  return [...cuentas];
}

const actas: Acta[] = [
  { id: "ac1", numero: "ACTA-2026-038", contrato: "OPS-2026-014", contratista: "Ana María Ríos Delgado", tipo: "PARCIAL", estado: "PENDIENTE_FIRMA", ejecucion: 72, valor: 5_850_000, fecha: haceDias(3), borradorIA: true },
  { id: "ac2", numero: "ACTA-2026-037", contrato: "OPS-2026-021", contratista: "Jorge Eliécer Pantoja Ruiz", tipo: "PARCIAL", estado: "FIRMADA", ejecucion: 61, valor: 6_120_000, fecha: haceDias(6), borradorIA: true },
  { id: "ac3", numero: "ACTA-2026-036", contrato: "OPS-2026-047", contratista: "Luisa Fernanda Castaño Vera", tipo: "PARCIAL", estado: "BORRADOR", ejecucion: 66, valor: 3_600_000, fecha: haceDias(8), borradorIA: false },
  { id: "ac4", numero: "ACTA-2025-214", contrato: "OPS-2025-119", contratista: "Luisa Fernanda Castaño Vera", tipo: "FINAL", estado: "FIRMADA", ejecucion: 100, valor: 40_800_000, fecha: "2025-12-28", borradorIA: false },
];

export async function listarActas(): Promise<Acta[]> {
  await latencia();
  return [...actas];
}

/* ------------------------------------------------------------------ */
/* Alertas y KPIs                                                      */
/* ------------------------------------------------------------------ */

const alertas: Alerta[] = [
  { id: "al1", nivel: "CRITICA", titulo: "Póliza RC vencida", detalle: "Ana María Ríos Delgado — contrato OPS-2026-014. Venció hace 12 días.", fecha: haceDias(12), entidad: "OPS-2026-014", leida: false },
  { id: "al2", nivel: "CRITICA", titulo: "Cuenta de cobro glosada", detalle: "CC-2026-0094 — Luisa Fernanda Castaño Vera. Requiere subsanación.", fecha: haceDias(8), entidad: "CC-2026-0094", leida: false },
  { id: "al3", nivel: "ADVERTENCIA", titulo: "RETHUS por vencer", detalle: "Carlos Andrés Mejía Otálora — vence en 21 días.", fecha: enDias(21), entidad: "RAD-2026-0417", leida: false },
  { id: "al4", nivel: "ADVERTENCIA", titulo: "2 documentos faltantes", detalle: "Carpeta RAD-2026-0417 sin certificado de seguridad social ni curso de bioseguridad.", fecha: haceDias(3), entidad: "RAD-2026-0417", leida: false },
  { id: "al5", nivel: "ADVERTENCIA", titulo: "Informe con soportes insuficientes", detalle: "INF-2026-09-047 — 2 soportes para 6 actividades programadas.", fecha: haceDias(9), entidad: "INF-2026-09-047", leida: true },
  { id: "al6", nivel: "INFO", titulo: "Acta lista para firma", detalle: "ACTA-2026-038 generada por IA, pendiente de revisión del supervisor.", fecha: haceDias(3), entidad: "ACTA-2026-038", leida: false },
  { id: "al7", nivel: "INFO", titulo: "Contrato próximo a vencer", detalle: "OPS-2026-033 vence el 31/12/2026. Evaluar renovación.", fecha: enDias(80), entidad: "OPS-2026-033", leida: false },
  { id: "al8", nivel: "INFO", titulo: "Documento ilegible detectado", detalle: "Título de contador en RAD-2026-0418 — confianza 41 %. Requiere reescaneo.", fecha: haceDias(1), entidad: "RAD-2026-0418", leida: false },
];

export async function listarAlertas(): Promise<Alerta[]> {
  await latencia();
  return [...alertas];
}

const kpis: Kpi[] = [
  { label: "Contratos activos", valor: "6", delta: "+2", deltaTipo: "positivo", detalle: "de 7 contratatos", icono: "contratos" },
  { label: "Alertas abiertas", valor: "7", delta: "+3", deltaTipo: "negativo", detalle: "2 críticas sin resolver", icono: "alertas" },
  { label: "Actas por firmar", valor: "1", delta: "-2", deltaTipo: "positivo", detalle: "borrador generado por IA", icono: "actas" },
  { label: "Cobros del mes", valor: "$ 21.22 M", delta: "+8 %", deltaTipo: "positivo", detalle: "5 cuentas de cobro", icono: "cobros" },
];

export async function listarKpis(): Promise<Kpi[]> {
  await latencia(300);
  return [...kpis];
}
