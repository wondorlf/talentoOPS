"use server";

/**
 * Repositorio de datos — **MariaDB vía Prisma**.
 *
 * TODA la UI consume estos métodos; ninguna pantalla importa datos de la base
 * directamente ni tiene consultas propias. Éste es el único lugar que conoce
 * Prisma, de modo que cambiar la persistencia no toca un solo componente.
 *
 * Los tipos que devuelve (`lib/data/tipos.ts`) son DTO de presentación:
 * identificadores como `string` (viajan por URL) y campos denormalizados que
 * se calculan aquí. Ver `docs/ARQUITECTURA.md`.
 *
 * ## Por qué `"use server"`
 *
 * Las pantallas del dashboard son componentes de cliente (usan `useQuery`,
 * estados de carga y diálogos). Si este módulo fuera un import normal,
 * `import { prisma } from "./prisma"` viajaría entero al navegador: el build de
 * `@prisma/client` para navegador existe, compila sin ruido y sólo falla cuando
 * se ejecuta, con `PrismaClient is unable to run in this browser environment`.
 * El resultado era que cada página se renderizaba por SSR y luego rompía al
 * hidratar, enseñando el estado de error en vez de los datos, y se repartían
 * ~2 MB de runtime inútiles en una red local de hospital.
 *
 * Con `"use server"` Next.js reemplaza cada export por un stub que hace una
 * petición al servidor. La ruta de importación, las firmas y los DTO no
 * cambian: sólo se añade un ida y vuelta por consulta, que en local es
 * despreciable frente a una consulta a MariaDB.
 *
 * Restricción que impone la directiva: **todos los exports deben ser funciones
 * `async`**. Los helpers de este archivo no se exportan.
 */

import { prisma } from "./prisma";
import { leerSesion } from "@/lib/sesion";
import { cargarDatosActa, type DatosActa } from "../actas/datos";
import type {
  Acta,
  Alerta,
  Contratista,
  Contrato,
  ContratoDetalle,
  CuentaCobro,
  DocumentoCheck,
  EstadoDocumento,
  EstadoRadicacion,
  Informe,
  Kpi,
  Radicacion,
  TipoPersonal,
} from "./tipos";

/* ------------------------------------------------------------------ */
/* Helpers de mapeo                                                    */
/* ------------------------------------------------------------------ */

const aId = (n: number) => String(n);
const aNumero = (v: unknown): number => {
  const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : 0;
  return Number.isFinite(n) ? n : 0;
};
const aISO = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");

/**
 * Estado de un ítem del checklist (dominio) → estado del documento (UI).
 *
 * El DDL modela el resultado del checklist con `OK/FALTA/VENCIDO/ILEGIBLE/
 * DUDOSO`, que responde a "¿se encontró el documento?"; la UI lo muestra como
 * estado del documento. `DUDOSO` se traduce a `PENDIENTE` porque aún no decide
 * nada: espera revisión humana.
 */
const ESTADO_CHECKLIST_A_DOCUMENTO: Record<string, EstadoDocumento> = {
  OK: "VALIDADO",
  FALTA: "PENDIENTE",
  VENCIDO: "VENCIDO",
  ILEGIBLE: "ILEGIBLE",
  DUDOSO: "PENDIENTE",
};

const ESTADO_RADICACION: Record<string, EstadoRadicacion> = {
  RADICADA: "RADICADA",
  EN_ANALISIS_IA: "EN_ANALISIS_IA",
  CON_FALTANTES: "CON_FALTANTES",
  COMPLETA: "COMPLETA",
  APROBADA: "APROBADA",
  DEVUELTA: "DEVUELTA",
};

const nombreCompleto = (c: { nombres: string; apellidos: string }) =>
  `${c.nombres} ${c.apellidos}`.trim();

/**
 * Blindaje de todas las consultas del dashboard.
 *
 * Los Server Actions son endpoints POST alcanzables directamente por URL: el
 * redirect del `app/dashboard/layout.tsx` protege el HTML pero **no** estas
 * llamadas, así que sin ésta cualquier visitante podría leer contratos,
 * documentos y datos personales de los contratistas sin iniciar sesión.
 *
 * Se exige la sesión aquí, en un solo sitio, para que ninguna función se
 * olvide de hacerlo.
 */
async function exigirSesion() {
  const sesion = await leerSesion();
  if (!sesion) {
    throw new Error("La sesión expiró. Vuelve a iniciar sesión para continuar.");
  }
  return sesion;
}

/* ------------------------------------------------------------------ */
/* Contratistas                                                        */
/* ------------------------------------------------------------------ */

const incluirTipoPersonal = { tipoPersonal: { select: { codigo: true } } } as const;

/** Completitud y faltantes se derivan de los documentos cargados. */
function resumirDocumentos(
  docs: { tipoDocumento: string; estado: string; fechaVencimiento: Date | null }[],
  requeridos: Set<string>,
) {
  const hoy = new Date();
  const cargados = new Set(docs.filter((d) => d.estado !== "PENDIENTE").map((d) => d.tipoDocumento));
  const faltantes = [...requeridos].filter((r) => !cargados.has(r)).length;
  const vencidos = docs.filter(
    (d) => d.estado === "VENCIDO" || (d.fechaVencimiento && d.fechaVencimiento < hoy),
  ).length;
  const total = requeridos.size || 1;
  return {
    completitud: Math.round(((total - faltantes) / total) * 100),
    documentosFaltantes: faltantes,
    documentosVencidos: vencidos,
  };
}

export async function listarContratistas(): Promise<Contratista[]> {
  await exigirSesion();

  const requeridosPorTipo = await prisma.checklistItem.groupBy({
    by: ["documentoEsperado"],
    where: { obligatorio: true, checklist: { activo: true } },
  });
  const requeridos = new Set(requeridosPorTipo.map((r) => r.documentoEsperado));

  const filas = await prisma.contratista.findMany({
    where: { activo: true },
    include: {
      ...incluirTipoPersonal,
      documentos: { select: { tipoDocumento: true, estado: true, fechaVencimiento: true } },
    },
    orderBy: [{ apellidos: "asc" }, { nombres: "asc" }],
  });

  return filas.map((c) => ({
    id: aId(c.id),
    nombres: c.nombres,
    apellidos: c.apellidos,
    documento: c.documento,
    profesion: c.profesion ?? "",
    especialidad: c.especialidad ?? undefined,
    tipoPersonal: c.tipoPersonal.codigo as TipoPersonal,
    email: c.email ?? "",
    telefono: c.telefono ?? undefined,
    estado: c.estado,
    creadoEn: aISO(c.creadoEn),
    ...resumirDocumentos(c.documentos, requeridos),
  }));
}

export async function obtenerContratista(id: string): Promise<Contratista | undefined> {
  await exigirSesion();

  const requeridosPorTipo = await prisma.checklistItem.groupBy({
    by: ["documentoEsperado"],
    where: { obligatorio: true, checklist: { activo: true } },
  });
  const requeridos = new Set(requeridosPorTipo.map((r) => r.documentoEsperado));

  const c = await prisma.contratista.findUnique({
    where: { id: Number(id) },
    include: {
      ...incluirTipoPersonal,
      documentos: { select: { tipoDocumento: true, estado: true, fechaVencimiento: true } },
    },
  });
  if (!c) return undefined;

  return {
    id: aId(c.id),
    nombres: c.nombres,
    apellidos: c.apellidos,
    documento: c.documento,
    profesion: c.profesion ?? "",
    especialidad: c.especialidad ?? undefined,
    tipoPersonal: c.tipoPersonal.codigo as TipoPersonal,
    email: c.email ?? "",
    telefono: c.telefono ?? undefined,
    estado: c.estado,
    creadoEn: aISO(c.creadoEn),
    ...resumirDocumentos(c.documentos, requeridos),
  };
}

/* ------------------------------------------------------------------ */
/* Contratos                                                           */
/* ------------------------------------------------------------------ */

export async function listarContratos(): Promise<Contrato[]> {
  await exigirSesion();

  const filas = await prisma.contrato.findMany({
    include: {
      contratista: { include: { tipoPersonal: { select: { codigo: true } } } },
      supervisor: { select: { nombres: true, apellidos: true } },
      actividades: { include: { soportes: { select: { iaValidado: true } } } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((k) => {
    // Ejecución ponderada: cada actividad aporta su peso si tiene soportes coherentes.
    const pesoTotal = k.actividades.reduce((s, a) => s + Number(a.peso), 0) || 1;
    const pesoEjecutado = k.actividades.reduce((s, a) => {
      const coherentes = a.soportes.filter((so) => so.iaValidado !== "INCONSISTENTE").length;
      return s + (coherentes > 0 ? Number(a.peso) : 0);
    }, 0);

    const meses = Math.max(
      1,
      Math.round((k.fechaFin.getTime() - k.fechaInicio.getTime()) / (1000 * 60 * 60 * 24 / 30)),
    );

    return {
      id: aId(k.id),
      numero: k.numero,
      contratistaId: aId(k.contratistaId),
      contratista: nombreCompleto(k.contratista),
      tipoPersonal: k.contratista.tipoPersonal.codigo as TipoPersonal,
      modalidad: k.modalidad,
      estado: k.estado,
      dependencia: k.dependencia ?? "",
      supervisor: k.supervisor ? nombreCompleto(k.supervisor) : "Sin asignar",
      valorMensual: Math.round(aNumero(k.valorTotal) / meses),
      valorTotal: aNumero(k.valorTotal),
      inicio: aISO(k.fechaInicio),
      fin: aISO(k.fechaFin),
      ejecucion: Math.round((pesoEjecutado / pesoTotal) * 100),
      actividadesTotal: k.actividades.length,
      actividadesValidadas: k.actividades.filter((a) =>
        a.soportes.some((so) => so.iaValidado !== "INCONSISTENTE"),
      ).length,
    };
  });
}

/**
 * Detalle de un contrato, con los originales que se le han cargado.
 *
 * Los documentos vienen con `numeroContrato` y `vinculoConfirmado`: el
 * extractor propone el número que leyó dentro del archivo y una persona
 * confirma. La pantalla debe distinguir los dos, porque un expediente con
 * diez minutas sin confirmar no está Diez minutas cargadas.
 */
export async function obtenerContrato(id: string): Promise<ContratoDetalle | undefined> {
  await exigirSesion();

  const k = await prisma.contrato.findUnique({
    where: { id: Number(id) },
    include: {
      contratista: { include: { tipoPersonal: { select: { codigo: true } } } },
      supervisor: { select: { nombres: true, apellidos: true } },
      actividades: { include: { soportes: { select: { iaValidado: true } } } },
      documentos: { orderBy: { creadoEn: "desc" } },
    },
  });
  if (!k) return undefined;

  const pesoTotal = k.actividades.reduce((s, a) => s + Number(a.peso), 0) || 1;
  const pesoEjecutado = k.actividades.reduce((s, a) => {
    const coherentes = a.soportes.filter((so) => so.iaValidado !== "INCONSISTENTE").length;
    return s + (coherentes > 0 ? Number(a.peso) : 0);
  }, 0);

  const meses = Math.max(
    1,
    Math.round((k.fechaFin.getTime() - k.fechaInicio.getTime()) / (1000 * 60 * 60 * 24 / 30)),
  );

  return {
    id: aId(k.id),
    numero: k.numero,
    contratistaId: aId(k.contratistaId),
    contratista: nombreCompleto(k.contratista),
    tipoPersonal: k.contratista.tipoPersonal.codigo as TipoPersonal,
    modalidad: k.modalidad,
    estado: k.estado,
    dependencia: k.dependencia ?? "",
    supervisor: k.supervisor ? nombreCompleto(k.supervisor) : "Sin asignar",
    valorMensual: Math.round(aNumero(k.valorTotal) / meses),
    valorTotal: aNumero(k.valorTotal),
    inicio: aISO(k.fechaInicio),
    fin: aISO(k.fechaFin),
    ejecucion: Math.round((pesoEjecutado / pesoTotal) * 100),
    actividadesTotal: k.actividades.length,
    actividadesValidadas: k.actividades.filter((a) =>
      a.soportes.some((so) => so.iaValidado !== "INCONSISTENTE"),
    ).length,
    objeto: k.objeto,
    nitContratante: k.nitContratante ?? null,
    cdp: k.cdp ?? null,
    rp: k.rp ?? null,
    rubro: k.rubro ?? null,
    basePeriodo: k.basePeriodo,
    horasContratadas: k.horasContratadas == null ? null : aNumero(k.horasContratadas),
    valorHora: k.valorHora == null ? null : aNumero(k.valorHora),
    valorAnticipo: k.valorAnticipo == null ? null : aNumero(k.valorAnticipo),
    documentos: k.documentos.map((d) => ({
      id: aId(d.id),
      codigo: d.codigoChecklist ?? null,
      tipo: d.tipoDocumento,
      nombreOriginal: d.nombreOriginal,
      bytes: d.tamanoBytes,
      // `estado` ya es del dominio documento, igual que el tipo de UI: no pasa
      // por ESTADO_CHECKLIST_A_DOCUMENTO, que traduce resultados de checklist
      // (OK/FALTA/DUDOSO), que es otra cosa.
      estado: d.estado as EstadoDocumento,
      origenTexto: d.origenTexto as "NATIVO" | "OCR",
      confianza: d.iaConfianza == null ? null : aNumero(d.iaConfianza),
      numeroContrato: d.numeroContrato ?? null,
      vinculoConfirmado: d.vinculoConfirmado,
      creadoEn: aISO(d.creadoEn),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Radicaciones + checklist IA                                         */
/* ------------------------------------------------------------------ */

const incluirChecklist = {
  contratista: { include: { tipoPersonal: { select: { codigo: true } } } },
  evaluaciones: {
    include: {
      checklist: { select: { nombre: true } },
      resultados: {
        include: { item: { select: { orden: true, nombre: true, obligatorio: true, requiereVencimiento: true } } },
        orderBy: { item: { orden: "asc" } },
      },
    },
    orderBy: { creadoEn: "desc" },
    take: 1,
  },
} as const;

function aDocumento(r: {
  id: number;
  estado: string;
  detalle: string | null;
  item: { orden: number; nombre: string; obligatorio: boolean; requiereVencimiento: boolean };
}): DocumentoCheck {
  return {
    id: aId(r.id),
    orden: r.item.orden,
    nombre: r.item.nombre,
    requerido: r.item.obligatorio,
    requiereVencimiento: r.item.requiereVencimiento,
    estado: ESTADO_CHECKLIST_A_DOCUMENTO[r.estado] ?? "PENDIENTE",
    // El detalle del resultado arrastra la confianza cuando la IA lo dejó escrita.
    confianza: r.detalle && /^\d{1,3}$/.test(r.detalle) ? Number(r.detalle) : undefined,
  };
}

function aRadicacionDTO(r: {
  id: number;
  radicado: string;
  contratistaId: number;
  estado: string;
  creadoEn: Date;
  documentosDetectados: number;
  confianzaPromedio: unknown;
  contratista: { nombres: string; apellidos: string; tipoPersonal: { codigo: string } };
  evaluaciones: { resultados: Parameters<typeof aDocumento>[0][] }[];
}): Radicacion {
  const documentos = r.evaluaciones[0]?.resultados.map(aDocumento) ?? [];
  return {
    id: aId(r.id),
    radicado: r.radicado,
    contratistaId: aId(r.contratistaId),
    contratista: nombreCompleto(r.contratista),
    tipoPersonal: r.contratista.tipoPersonal.codigo as TipoPersonal,
    estado: ESTADO_RADICACION[r.estado] ?? "RADICADA",
    fecha: aISO(r.creadoEn),
    documentosDetectados: r.documentosDetectados,
    confianzaPromedio: aNumero(r.confianzaPromedio),
    faltantes: documentos.filter((d) => d.estado === "PENDIENTE" && d.requerido).length,
    vencidos: documentos.filter((d) => d.estado === "VENCIDO").length,
    documentos,
  };
}

export async function listarRadicaciones(): Promise<Radicacion[]> {
  await exigirSesion();

  const filas = await prisma.radicacion.findMany({
    include: incluirChecklist,
    orderBy: { creadoEn: "desc" },
  });
  return filas.map(aRadicacionDTO);
}

export async function obtenerRadicacion(id: string): Promise<Radicacion | undefined> {
  await exigirSesion();

  const r = await prisma.radicacion.findUnique({
    where: { id: Number(id) },
    include: incluirChecklist,
  });
  return r ? aRadicacionDTO(r) : undefined;
}

/* ------------------------------------------------------------------ */
/* Informes, cobros y actas                                             */
/* ------------------------------------------------------------------ */

export async function listarInformes(): Promise<Informe[]> {
  await exigirSesion();

  const filas = await prisma.informe.findMany({
    include: {
      contrato: { select: { numero: true } },
      contratista: { select: { nombres: true, apellidos: true } },
      _count: { select: { soportes: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((i) => ({
    id: aId(i.id),
    numero: i.numero,
    contrato: i.contrato.numero,
    contratista: nombreCompleto(i.contratista),
    periodo: aNombrePeriodo(i.periodo),
    estado: i.estado,
    soportes: i._count.soportes,
    ejecucion: aNumero(i.porcentajeEjecucion),
    valor: 0, // el valor sale de la cuenta de cobro asociada; se completa al consultarla
    fecha: aISO(i.creadoEn),
  }));
}

export async function listarCuentas(): Promise<CuentaCobro[]> {
  await exigirSesion();

  const filas = await prisma.cuentaCobro.findMany({
    include: {
      contrato: { select: { numero: true, contratista: { select: { nombres: true, apellidos: true } } } },
      informe: { select: { periodo: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((c) => ({
    id: aId(c.id),
    numero: c.numero,
    tipo: c.tipo,
    contrato: c.contrato.numero,
    contratista: nombreCompleto(c.contrato.contratista),
    periodo: aNombrePeriodo(c.informe.periodo),
    valor: aNumero(c.valorCalculado),
    estado: c.estado,
    fecha: aISO(c.creadoEn),
    ejecucion: aNumero(c.porcentajeEjecucion),
  }));
}

export async function listarActas(): Promise<Acta[]> {
  await exigirSesion();

  const filas = await prisma.acta.findMany({
    include: {
      cuentaCobro: { select: { tipo: true } },
      contrato: { select: { numero: true, contratista: { select: { nombres: true, apellidos: true } } } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((a) => ({
    id: aId(a.id),
    numero: a.numero,
    contrato: a.contrato.numero,
    contratista: nombreCompleto(a.contrato.contratista),
    tipo: a.cuentaCobro.tipo,
    estado: a.estado,
    ejecucion: aNumero(a.porcentajeEjecucion),
    valor: aNumero(a.valorPagado),
    fecha: aISO(a.creadoEn),
    borradorIA: a.estado === "GENERADA_IA",
  }));
}

/**
 * Vista en pantalla de un acta, con el **mismo** `DatosActa` que alimenta el
 * `.xlsx` y el PDF.
 *
 * Es el punto donde la regla de negocio se expone a la persona que firma: la
 * base del periodo, las horas certificadas, el valor que la cláusula de pago
 * dice que corresponde y cualquier descuadre contra la cuenta de cobro. Como
 * las tres salidas (pantalla, Excel, PDF) leen ésta función, no puede haber un
 * número distinto en cada una.
 */
export async function obtenerActaDetalle(id: string): Promise<DatosActa | null> {
  await exigirSesion();

  const actaId = Number(id);
  if (!Number.isInteger(actaId) || actaId <= 0) return null;

  return cargarDatosActa(actaId);
}

/** '2026-09' → 'Septiembre 2026' (es-CO, sin depender de la zona horaria). */
const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

function aNombrePeriodo(periodo: string): string {
  const [anio, mes] = periodo.split("-");
  const i = Number(mes) - 1;
  if (!Number.isFinite(i) || i < 0 || i > 11) return periodo;
  return `${MESES[i]} ${anio}`;
}

/* ------------------------------------------------------------------ */
/* Alertas y KPIs                                                      */
/* ------------------------------------------------------------------ */

export async function listarAlertas(): Promise<Alerta[]> {
  await exigirSesion();

  const filas = await prisma.alerta.findMany({
    orderBy: [
      { atendida: "asc" },
      { severidad: "desc" },
      { creadoEn: "desc" },
    ],
  });

  return filas.map((a) => ({
    id: aId(a.id),
    severidad: a.severidad,
    titulo: a.mensaje,
    detalle: a.mensaje,
    fecha: aISO(a.creadoEn),
    entidad: a.entidad ? `${a.entidad}${a.entidadId ? ` #${a.entidadId}` : ""}` : "—",
    leida: a.atendida,
  }));
}

export async function listarKpis(): Promise<Kpi[]> {
  await exigirSesion();

  const [contratosActivos, alertasAbiertas, actasPorFirmar, cobrosMes] = await Promise.all([
    prisma.contrato.count({ where: { estado: "EN_EJECUCION" } }),
    prisma.alerta.count({ where: { atendida: false } }),
    prisma.acta.count({ where: { estado: { in: ["BORRADOR", "GENERADA_IA", "EN_REVISION"] } } }),
    prisma.cuentaCobro.aggregate({
      where: { creadoEn: { gte: inicioDeMes() } },
      _sum: { valorCalculado: true },
      _count: true,
    }),
  ]);

  const criticas = await prisma.alerta.count({ where: { atendida: false, severidad: "ALTA" } });

  return [
    {
      label: "Contratos activos",
      valor: String(contratosActivos),
      detalle: "en ejecución",
      icono: "contratos",
    },
    {
      label: "Alertas abiertas",
      valor: String(alertasAbiertas),
      delta: criticas > 0 ? `${criticas} críticas` : undefined,
      deltaTipo: criticas > 0 ? "negativo" : "neutro",
      detalle: `${criticas} sin resolver`,
      icono: "alertas",
    },
    {
      label: "Actas por firmar",
      valor: String(actasPorFirmar),
      detalle: "esperan revisión del supervisor",
      icono: "actas",
    },
    {
      label: "Cobros del mes",
      valor: formatearMoneda(aNumero(cobrosMes._sum.valorCalculado)),
      detalle: `${cobrosMes._count} cuenta(s) de cobro`,
      icono: "cobros",
    },
  ];
}

function inicioDeMes() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

const formatearMoneda = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(v);
