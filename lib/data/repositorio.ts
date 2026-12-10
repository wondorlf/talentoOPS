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
import {
  porcentajeAcumulado,
  porcentajeDelPeriodo,
  valorMensualPactado,
} from "./ejecucion";
import type {
  Acta,
  Alerta,
  ChecklistPersonal,
  Contratista,
  Contrato,
  ContratoDetalle,
  CuentaCobro,
  DocumentoCheck,
  EstadoDocumento,
  EstadoRadicacion,
  ExpedienteContratista,
  Informe,
  InformeDetalle,
  Kpi,
  Radicacion,
  Rol,
  TipoPersonal,
  UsuarioLista,
} from "./tipos";

/* ------------------------------------------------------------------ */
/* Helpers de mapeo                                                    */
/* ------------------------------------------------------------------ */

const aId = (n: number) => String(n);
/**
 * Convierte a número lo que devuelve Prisma.
 *
 * Los `Decimal` de MariaDB no son `number` ni `string`: son objetos. La versión
 * anterior los trataba como 0, así que todas las cifras y porcentajes se veían
 * en cero. `Number()` sí los convierte (usan `valueOf`).
 */
const aNumero = (v: unknown): number => {
  if (v === null || v === undefined) return 0;
  const n = typeof v === "number" ? v : Number(v);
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

/**
 * Requisitos obligatorios por perfil de personal.
 *
 * Cada tipo tiene su propio checklist. Antes se construía un conjunto global
 * con los 588 ítems de los nueve checklists, así que un médico quedaba medido
 * contra los cursos de un conductor y jamás podía llegar al 100 %.
 */
async function requeridosPorTipoPersonal(): Promise<Map<number, Set<string>>> {
  const checklists = await prisma.checklist.findMany({
    where: { activo: true },
    select: {
      tipoPersonalId: true,
      items: { where: { obligatorio: true }, select: { documentoEsperado: true } },
    },
  });

  const mapa = new Map<number, Set<string>>();
  for (const ch of checklists) {
    const set = mapa.get(ch.tipoPersonalId) ?? new Set<string>();
    ch.items.forEach((i) => set.add(i.documentoEsperado));
    mapa.set(ch.tipoPersonalId, set);
  }
  return mapa;
}

export async function listarContratistas(): Promise<Contratista[]> {
  await exigirSesion();

  const requeridos = await requeridosPorTipoPersonal();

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
    ...resumirDocumentos(c.documentos, requeridos.get(c.tipoPersonalId) ?? new Set()),
  }));
}

export async function listarTiposPersonal(): Promise<
  { codigo: string; nombre: string; grupo: string }[]
> {
  await exigirSesion();
  return prisma.tipoPersonal.findMany({
    orderBy: { nombre: "asc" },
    select: { codigo: true, nombre: true, grupo: true },
  });
}

/**
 * Checklists activos con sus requisitos, leídos de la base.
 *
 * Es la misma fuente que usa la radicación: si Talento Humano agrega un
 * requisito aquí, el próximo radicado nace con esa fila. La pantalla ya no
 * muestra una copia estática del formato.
 */
export async function listarChecklists(): Promise<ChecklistPersonal[]> {
  await exigirSesion();

  const tipos = await prisma.tipoPersonal.findMany({
    orderBy: { nombre: "asc" },
    select: {
      codigo: true,
      nombre: true,
      checklists: {
        where: { activo: true },
        orderBy: { version: "desc" },
        take: 1,
        select: {
          id: true,
          nombre: true,
          version: true,
          items: {
            orderBy: { orden: "asc" },
            select: {
              id: true,
              orden: true,
              referencia: true,
              seccion: true,
              nombre: true,
              documentoEsperado: true,
              obligatorio: true,
              requiereVencimiento: true,
              vigenciaMeses: true,
              aplicaA: true,
              resultadoEsperado: true,
            },
          },
        },
      },
    },
  });

  return tipos.map((t) => {
    const checklist = t.checklists[0];
    return {
      checklistId: checklist ? aId(checklist.id) : "",
      tipo: t.codigo as TipoPersonal,
      tipoNombre: t.nombre,
      nombre: checklist?.nombre ?? "Sin checklist activo",
      version: checklist?.version ?? 0,
      items: (checklist?.items ?? []).map((i) => ({
        id: aId(i.id),
        orden: i.orden,
        referencia: i.referencia,
        seccion: i.seccion,
        nombre: i.nombre,
        codigo: i.documentoEsperado,
        obligatorio: i.obligatorio,
        requiereVencimiento: i.requiereVencimiento,
        vigenciaMeses: i.vigenciaMeses,
        aplicaA: i.aplicaA,
        resultadoEsperado: i.resultadoEsperado,
      })),
    };
  });
}


/**
 * Usuarios y sus roles, sólo para la pantalla de administración.
 *
 * La ruta ya está limitada a ADMIN en el middleware, pero esta función es
 * alcanzable como Server Action directa; por eso vuelve a comprobar el rol.
 */
export async function listarUsuarios(): Promise<UsuarioLista[]> {
  const sesion = await exigirSesion();
  if (!sesion.roles.includes("ADMIN")) {
    throw new Error("No tienes permiso para ver los usuarios del sistema.");
  }

  const filas = await prisma.usuario.findMany({
    orderBy: [{ activo: "desc" }, { nombres: "asc" }],
    select: {
      id: true,
      nombres: true,
      apellidos: true,
      email: true,
      activo: true,
      roles: { select: { rol: { select: { codigo: true } } } },
    },
  });

  return filas.map((u) => ({
    id: aId(u.id),
    nombre: `${u.nombres} ${u.apellidos}`.trim(),
    email: u.email,
    roles: u.roles.map((r) => r.rol.codigo as Rol),
    activo: u.activo,
  }));
}

export async function obtenerContratista(id: string): Promise<Contratista | undefined> {
  await exigirSesion();

  const requeridos = await requeridosPorTipoPersonal();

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
    ...resumirDocumentos(c.documentos, requeridos.get(c.tipoPersonalId) ?? new Set()),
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
      informes: { select: { valorEjecutado: true, estado: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((k) => {
    // Avance económico: lo ejecutado en los informes no rechazados frente al
    // valor total. Las actividades ya no pesan en el porcentaje.
    const valorTotal = aNumero(k.valorTotal);
    const valorEjecutado = k.informes
      .filter((i) => i.estado !== "RECHAZADO")
      .reduce((s, i) => s + aNumero(i.valorEjecutado), 0);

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
      valorMensual: Math.round(
        valorMensualPactado(valorTotal, k.fechaInicio, k.fechaFin),
      ),
      valorTotal,
      valorEjecutado,
      inicio: aISO(k.fechaInicio),
      fin: aISO(k.fechaFin),
      ejecucion: porcentajeAcumulado(valorEjecutado, valorTotal),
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
      informes: { select: { valorEjecutado: true, estado: true } },
      documentos: { orderBy: { creadoEn: "desc" } },
    },
  });
  if (!k) return undefined;

  const valorTotal = aNumero(k.valorTotal);
  const valorEjecutado = k.informes
    .filter((i) => i.estado !== "RECHAZADO")
    .reduce((s, i) => s + aNumero(i.valorEjecutado), 0);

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
    valorMensual: Math.round(
      valorMensualPactado(valorTotal, k.fechaInicio, k.fechaFin),
    ),
    valorTotal,
    valorEjecutado,
    inicio: aISO(k.fechaInicio),
    fin: aISO(k.fechaFin),
    ejecucion: porcentajeAcumulado(valorEjecutado, valorTotal),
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
    faltantes: documentos.filter(
      (d) => d.requerido && (d.estado === "PENDIENTE" || d.estado === "ILEGIBLE"),
    ).length,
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
      contrato: {
        select: { numero: true, valorTotal: true, fechaInicio: true, fechaFin: true },
      },
      contratista: { select: { nombres: true, apellidos: true } },
      _count: { select: { soportes: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((i) => {
    const valor = aNumero(i.valorEjecutado);
    return {
      id: aId(i.id),
      numero: i.numero,
      contrato: i.contrato.numero,
      contratistaId: aId(i.contratistaId),
      contratista: nombreCompleto(i.contratista),
      periodo: aNombrePeriodo(i.periodo),
      estado: i.estado,
      soportes: i._count.soportes,
      ejecucion: porcentajeDelPeriodo(
        valor,
        aNumero(i.contrato.valorTotal),
        i.contrato.fechaInicio,
        i.contrato.fechaFin,
      ),
      valor,
      fecha: aISO(i.creadoEn),
    };
  });
}

export async function obtenerInforme(id: string): Promise<InformeDetalle | undefined> {
  await exigirSesion();

  const informeId = Number(id);
  if (!Number.isInteger(informeId) || informeId <= 0) return undefined;

  const i = await prisma.informe.findUnique({
    where: { id: informeId },
    include: {
      contrato: {
        select: {
          id: true,
          numero: true,
          valorTotal: true,
          fechaInicio: true,
          fechaFin: true,
        },
      },
      contratista: { select: { nombres: true, apellidos: true } },
      soportes: { orderBy: { id: "asc" } },
    },
  });
  if (!i) return undefined;

  const valor = aNumero(i.valorEjecutado);

  return {
    id: aId(i.id),
    numero: i.numero,
    contratoId: aId(i.contratoId),
    contrato: i.contrato.numero,
    contratistaId: aId(i.contratistaId),
    contratista: nombreCompleto(i.contratista),
    periodo: aNombrePeriodo(i.periodo),
    periodoISO: i.periodo,
    estado: i.estado,
    soportes: i.soportes.length,
    ejecucion: porcentajeDelPeriodo(
      valor,
      aNumero(i.contrato.valorTotal),
      i.contrato.fechaInicio,
      i.contrato.fechaFin,
    ),
    valor,
    valorPagado: i.valorPagado == null ? undefined : aNumero(i.valorPagado),
    fecha: aISO(i.creadoEn),
    tipo: i.tipo,
    fechaDesde: aISO(i.fechaDesde) || undefined,
    fechaHasta: aISO(i.fechaHasta) || undefined,
    horasCertificadas: i.horasCertificadas == null ? undefined : aNumero(i.horasCertificadas),
    rp: i.rp ?? null,
    rubro: i.rubro ?? null,
    descripcion: i.descripcion ?? "",
    soportesDetalle: i.soportes.map((s) => {
      const punto = s.archivoUrl.lastIndexOf(".");
      const extension = punto >= 0 ? s.archivoUrl.slice(punto) : "";
      return {
        id: aId(s.id),
        descripcion: s.descripcion ?? "",
        nombreArchivo: s.nombreOriginal ?? `${s.descripcion ?? "anexo"}${extension}`,
        bytes: s.tamanoBytes ?? undefined,
        fechaActividad: aISO(s.fechaActividad) || undefined,
        iaValidado: s.iaValidado,
        confianza: s.iaConfianza == null ? undefined : aNumero(s.iaConfianza),
        creadoEn: aISO(s.creadoEn),
        actualizadoEn: aISO(s.actualizadoEn),
      };
    }),
  };
}

export async function listarCuentas(): Promise<CuentaCobro[]> {
  await exigirSesion();

  const filas = await prisma.cuentaCobro.findMany({
    include: {
      contrato: {
        select: {
          numero: true,
          contratistaId: true,
          valorTotal: true,
          fechaInicio: true,
          fechaFin: true,
          contratista: { select: { nombres: true, apellidos: true } },
        },
      },
      informe: { select: { periodo: true, valorEjecutado: true } },
      _count: { select: { actas: true } },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((c) => {
    // La propuesta vigente es la ejecución económica del informe; si no está
    // diligenciada, se mantiene el valor con el que se generó la cuenta.
    const valor = aNumero(c.informe.valorEjecutado) || aNumero(c.valorCalculado);
    return {
      id: aId(c.id),
      numero: c.numero,
      tipo: c.tipo,
      contrato: c.contrato.numero,
      contratistaId: aId(c.contrato.contratistaId),
      contratista: nombreCompleto(c.contrato.contratista),
      periodo: aNombrePeriodo(c.informe.periodo),
      valor,
      estado: c.estado,
      fecha: aISO(c.creadoEn),
      ejecucion: porcentajeDelPeriodo(
        valor,
        aNumero(c.contrato.valorTotal),
        c.contrato.fechaInicio,
        c.contrato.fechaFin,
      ),
      tieneActa: c._count.actas > 0,
    };
  });
}

export async function listarActas(): Promise<Acta[]> {
  await exigirSesion();

  const filas = await prisma.acta.findMany({
    include: {
      cuentaCobro: { select: { tipo: true } },
      contrato: {
        select: {
          numero: true,
          contratistaId: true,
          contratista: { select: { nombres: true, apellidos: true } },
        },
      },
    },
    orderBy: { creadoEn: "desc" },
  });

  return filas.map((a) => ({
    id: aId(a.id),
    numero: a.numero,
    contrato: a.contrato.numero,
    contratistaId: aId(a.contrato.contratistaId),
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

/* ------------------------------------------------------------------ */
/* Expediente del contratista                                          */
/* ------------------------------------------------------------------ */

/**
 * Nombres legibles del catálogo de documentos. El código crudo se guarda en
 * mayúsculas (`HOJA_DE_VIDA`), pero en pantalla debe leerse "Hoja de vida".
 */
const NOMBRE_DOCUMENTO: Record<string, string> = {
  HOJA_DE_VIDA: "Hoja de vida",
  HOJA_DE_VIDA_SIGEP: "Hoja de vida (SIGEP)",
  CEDULA: "Cédula de ciudadanía",
  TITULO: "Título profesional",
  RETHUS: "RETHUS",
  ESPECIALIDAD: "Certificado de especialidad",
  VACUNACION: "Certificado de vacunación",
  EPS: "Afiliación a EPS",
  ARL: "Afiliación a ARL",
  SEGURIDAD_SOCIAL: "Planilla de seguridad social",
  CERTIFICADO: "Certificado",
  PLAN_ANUAL_ADQUISICIONES: "Plan Anual de Adquisiciones",
  ESTUDIO_PREVIO: "Estudio previo",
};

function nombreDocumento(codigo: string) {
  return (
    NOMBRE_DOCUMENTO[codigo] ??
    codigo
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/^./, (l) => l.toUpperCase())
  );
}

/**
 * Expediente completo de un contratista.
 *
 * Se compone con los listados ya existentes (contratos, informes, cuentas,
 * actas y radicaciones) filtrados por persona, en vez de duplicar aquí su
 * mapeo. El hospital maneja decenas de contratos, no miles, así que el costo
 * de traer las listas es despreciable y se evita que el expediente y el módulo
 * muestren números distintos.
 */
export async function obtenerExpedienteContratista(
  id: string,
): Promise<ExpedienteContratista | undefined> {
  await exigirSesion();

  const contratistaId = Number(id);
  if (!Number.isInteger(contratistaId) || contratistaId <= 0) return undefined;

  const [contratista, documentos, radicaciones, contratos, informes, cuentas, actas] =
    await Promise.all([
      obtenerContratista(id),
      prisma.contratistaDocumento.findMany({
        where: { contratistaId },
        orderBy: [{ tipoDocumento: "asc" }, { creadoEn: "desc" }],
      }),
      listarRadicaciones(),
      listarContratos(),
      listarInformes(),
      listarCuentas(),
      listarActas(),
    ]);

  if (!contratista) return undefined;

  return {
    contratista,
    documentos: documentos.map((d) => ({
      id: aId(d.id),
      codigo: d.tipoDocumento,
      nombre: nombreDocumento(d.tipoDocumento),
      estado: d.estado as EstadoDocumento,
      vencimiento: aISO(d.fechaVencimiento) || undefined,
      confianza: d.iaConfianza != null ? aNumero(d.iaConfianza) : undefined,
      nombreArchivo: d.nombreOriginal ?? undefined,
      bytes: d.tamanoBytes ?? undefined,
      creadoEn: aISO(d.creadoEn),
    })),
    radicaciones: radicaciones.filter((r) => r.contratistaId === id),
    contratos: contratos.filter((c) => c.contratistaId === id),
    informes: informes.filter((i) => i.contratistaId === id),
    cuentas: cuentas.filter((c) => c.contratistaId === id),
    actas: actas.filter((a) => a.contratistaId === id),
  };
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
    tipo: a.tipo,
    severidad: a.severidad,
    titulo: a.mensaje,
    detalle: a.mensaje,
    fecha: aISO(a.creadoEn),
    entidad: a.entidad ? `${a.entidad}${a.entidadId ? ` #${a.entidadId}` : ""}` : "—",
    entidadTipo: a.entidad ?? null,
    entidadId: a.entidadId ? aId(a.entidadId) : null,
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
