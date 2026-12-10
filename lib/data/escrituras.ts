"use server";

/**
 * Escrituras del sistema — **Server Actions**.
 *
 * Todo lo que crea o cambia estado pasa por aquí. La regla es la misma que en
 * `repositorio.ts`: ninguna pantalla habla con Prisma, ninguna arma SQL y toda
 * entrada se valida con zod antes de tocar la base.
 *
 * Cada acción:
 *   1. exige sesión (y roles cuando corresponde),
 *   2. valida el cuerpo,
 *   3. escribe en una transacción cuando hay más de una tabla,
 *   4. deja un registro en `auditoria` con el usuario real.
 *
 * Ninguna acción confía en el rol que diga el navegador: se lee de la cookie
 * firmada, que es la que emitió el servidor al validar la contraseña.
 */

import { z } from "zod";
import type {
  BasePeriodo,
} from "@prisma/client";
import { prisma } from "./prisma";
import { leerSesion, type Sesion } from "@/lib/sesion";
import { valorEnLetras } from "@/lib/actas/datos";
import {
  porcentajeDelPeriodo,
  valorMensualPactado,
} from "./ejecucion";
import type { Rol } from "./tipos";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function exigirSesion(roles?: Rol[]): Promise<Sesion> {
  const sesion = await leerSesion();
  if (!sesion) throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
  if (roles && !roles.some((r) => sesion.roles.includes(r))) {
    throw new Error("No tienes permiso para realizar esta acción.");
  }
  return sesion;
}

async function auditar(
  sesion: Sesion,
  accion: string,
  entidad: string,
  entidadId: number | null,
  detalle?: unknown,
) {
  try {
    await prisma.auditoria.create({
      data: {
        usuarioId: sesion.usuarioId,
        accion,
        entidad,
        entidadId,
        detalle: (detalle ?? undefined) as object | undefined,
      },
    });
  } catch {
    // La auditoría no debe tumbar la operación de negocio.
  }
}

function primerError(resultado: { success: false; error: z.ZodError }): never {
  throw new Error(resultado.error.issues[0]?.message ?? "Datos inválidos.");
}

const fechaISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener el formato AAAA-MM-DD.")
  .transform((v) => new Date(`${v}T00:00:00`));

/** Igual que `fechaISO`, pero los formularios mandan "" cuando el campo va vacío. */
const fechaOpcionalISO = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  fechaISO.optional(),
);

const periodoISO = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "El periodo debe tener el formato AAAA-MM.");

/** Número consecutivo por año: INF-2026-004, CC-2026-002, ACTA-2026-003… */
async function siguienteNumero(
  prefijo: string,
  ultimo: { numero: string } | null,
  ancho = 3,
): Promise<string> {
  const anio = new Date().getFullYear();
  const base = `${prefijo}-${anio}-`;
  const consecutivo =
    ultimo && ultimo.numero.startsWith(base)
      ? Number(ultimo.numero.slice(base.length)) + 1
      : 1;
  return `${base}${String(Number.isFinite(consecutivo) ? consecutivo : 1).padStart(ancho, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Contratistas                                                        */
/* ------------------------------------------------------------------ */

const esquemaContratista = z.object({
  nombres: z.string().trim().min(2, "Ingresa los nombres.").max(120),
  apellidos: z.string().trim().min(2, "Ingresa los apellidos.").max(120),
  documento: z.string().trim().min(5, "El documento debe tener al menos 5 caracteres.").max(30),
  tipoPersonal: z.string().trim().min(2, "Selecciona el tipo de personal.").max(40),
  profesion: z.string().trim().max(120).optional().default(""),
  especialidad: z.string().trim().max(120).optional().default(""),
  telefono: z.string().trim().max(40).optional().default(""),
  email: z
    .union([z.literal(""), z.string().trim().email("Correo inválido.").max(160)])
    .optional()
    .default(""),
});

export interface EntradaContratista {
  nombres: string;
  apellidos: string;
  documento: string;
  tipoPersonal: string;
  profesion?: string;
  especialidad?: string;
  telefono?: string;
  email?: string;
}

export async function crearContratista(entrada: EntradaContratista): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO"]);
  const parsed = esquemaContratista.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const tipo = await prisma.tipoPersonal.findUnique({
    where: { codigo: datos.tipoPersonal },
    select: { id: true },
  });
  if (!tipo) throw new Error("El tipo de personal seleccionado no existe.");

  const duplicado = await prisma.contratista.findUnique({
    where: { documento: datos.documento },
    select: { id: true },
  });
  if (duplicado) throw new Error("Ya existe un contratista con ese documento.");

  const creado = await prisma.contratista.create({
    data: {
      tipoPersonalId: tipo.id,
      nombres: datos.nombres,
      apellidos: datos.apellidos,
      documento: datos.documento,
      profesion: datos.profesion || null,
      especialidad: datos.especialidad || null,
      telefono: datos.telefono || null,
      email: datos.email || null,
      estado: "EN_VERIFICACION",
    },
    select: { id: true },
  });

  await auditar(sesion, "CREAR", "contratista", creado.id, {
    documento: datos.documento,
    nombre: `${datos.nombres} ${datos.apellidos}`,
  });

  return { id: String(creado.id) };
}

export async function actualizarContratista(
  id: string,
  entrada: EntradaContratista,
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO"]);
  const contratistaId = Number(id);
  if (!Number.isInteger(contratistaId) || contratistaId <= 0) {
    throw new Error("Contratista inválido.");
  }

  const parsed = esquemaContratista.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const tipo = await prisma.tipoPersonal.findUnique({
    where: { codigo: datos.tipoPersonal },
    select: { id: true },
  });
  if (!tipo) throw new Error("El tipo de personal seleccionado no existe.");

  const duplicado = await prisma.contratista.findFirst({
    where: { documento: datos.documento, NOT: { id: contratistaId } },
    select: { id: true },
  });
  if (duplicado) throw new Error("Otro contratista ya tiene ese documento.");

  await prisma.contratista.update({
    where: { id: contratistaId },
    data: {
      tipoPersonalId: tipo.id,
      nombres: datos.nombres,
      apellidos: datos.apellidos,
      documento: datos.documento,
      profesion: datos.profesion || null,
      especialidad: datos.especialidad || null,
      telefono: datos.telefono || null,
      email: datos.email || null,
    },
  });

  await auditar(sesion, "ACTUALIZAR", "contratista", contratistaId, {
    documento: datos.documento,
  });

  return { id: String(contratistaId) };
}

const ESTADOS_CONTRATISTA = ["EN_VERIFICACION", "APROBADO", "RECHAZADO", "INACTIVO"] as const;

export async function cambiarEstadoContratista(
  id: string,
  estado: (typeof ESTADOS_CONTRATISTA)[number],
): Promise<{ id: string; estado: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO"]);
  if (!ESTADOS_CONTRATISTA.includes(estado)) throw new Error("Estado inválido.");

  const contratistaId = Number(id);
  if (!Number.isInteger(contratistaId) || contratistaId <= 0) {
    throw new Error("Contratista inválido.");
  }

  await prisma.contratista.update({ where: { id: contratistaId }, data: { estado } });
  await auditar(sesion, "CAMBIAR_ESTADO", "contratista", contratistaId, { estado });

  return { id: String(contratistaId), estado };
}

/* ------------------------------------------------------------------ */
/* Contratos                                                           */
/* ------------------------------------------------------------------ */

const MODALIDADES = ["HORAS", "ACTIVIDADES", "MONTO_FIJO"] as const;
const BASES = ["CALENDARIO", "CORTE", "HORAS"] as const;

const esquemaContrato = z
  .object({
    numero: z.string().trim().min(3, "Ingresa el número de contrato.").max(60),
    contratistaId: z.string().trim().min(1, "Selecciona el contratista."),
    objeto: z.string().trim().min(10, "Describe el objeto del contrato.").max(500),
    dependencia: z.string().trim().max(120).optional().default(""),
    modalidad: z.enum(MODALIDADES, { message: "Selecciona la modalidad." }),
    basePeriodo: z.enum(BASES).default("CALENDARIO"),
    valorTotal: z.coerce.number().positive("El valor total debe ser mayor que cero."),
    valorHora: z.coerce.number().nonnegative().optional(),
    horasContratadas: z.coerce.number().nonnegative().optional(),
    fechaInicio: fechaISO,
    fechaFin: fechaISO,
    cdp: z.string().trim().max(30).optional().default(""),
    rp: z.string().trim().max(30).optional().default(""),
    rubro: z.string().trim().max(80).optional().default(""),
  })
  .refine((d) => d.fechaFin >= d.fechaInicio, {
    message: "La fecha de fin no puede ser anterior a la de inicio.",
    path: ["fechaFin"],
  });

export interface EntradaContrato {
  numero: string;
  contratistaId: string;
  objeto: string;
  dependencia?: string;
  modalidad: (typeof MODALIDADES)[number];
  basePeriodo?: (typeof BASES)[number];
  valorTotal: number | string;
  valorHora?: number | string;
  horasContratadas?: number | string;
  fechaInicio: string;
  fechaFin: string;
  cdp?: string;
  rp?: string;
  rubro?: string;
}

export async function crearContrato(entrada: EntradaContrato): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "JURIDICO", "SUPERVISOR"]);
  const parsed = esquemaContrato.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const contratistaId = Number(datos.contratistaId);
  if (!Number.isInteger(contratistaId) || contratistaId <= 0) {
    throw new Error("Contratista inválido.");
  }

  const contratista = await prisma.contratista.findUnique({
    where: { id: contratistaId },
    select: { id: true, estado: true },
  });
  if (!contratista) throw new Error("El contratista seleccionado no existe.");
  if (contratista.estado !== "APROBADO") {
    throw new Error("Sólo se puede contratar a un contratista con el expediente aprobado.");
  }

  const duplicado = await prisma.contrato.findUnique({
    where: { numero: datos.numero },
    select: { id: true },
  });
  if (duplicado) throw new Error("Ya existe un contrato con ese número.");

  const creado = await prisma.contrato.create({
    data: {
      numero: datos.numero,
      contratistaId,
      supervisorId: sesion.usuarioId,
      objeto: datos.objeto,
      dependencia: datos.dependencia || null,
      modalidad: datos.modalidad as never,
      basePeriodo: datos.basePeriodo as BasePeriodo,
      valorTotal: datos.valorTotal,
      valorHora: datos.valorHora ?? null,
      horasContratadas: datos.horasContratadas ?? null,
      fechaInicio: datos.fechaInicio,
      fechaFin: datos.fechaFin,
      cdp: datos.cdp || null,
      rp: datos.rp || null,
      rubro: datos.rubro || null,
      estado: "BORRADOR",
    },
    select: { id: true },
  });

  await auditar(sesion, "CREAR", "contrato", creado.id, {
    numero: datos.numero,
    contratistaId,
  });

  return { id: String(creado.id) };
}

const ESTADOS_CONTRATO = [
  "BORRADOR",
  "EN_EJECUCION",
  "SUSPENDIDO",
  "TERMINADO",
  "LIQUIDADO",
] as const;

export async function cambiarEstadoContrato(
  id: string,
  estado: (typeof ESTADOS_CONTRATO)[number],
): Promise<{ id: string; estado: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "JURIDICO", "SUPERVISOR"]);
  if (!ESTADOS_CONTRATO.includes(estado)) throw new Error("Estado inválido.");

  const contratoId = Number(id);
  if (!Number.isInteger(contratoId) || contratoId <= 0) throw new Error("Contrato inválido.");

  const actual = await prisma.contrato.findUnique({
    where: { id: contratoId },
    select: { estado: true, numero: true },
  });
  if (!actual) throw new Error("El contrato no existe.");
  if (actual.estado === estado) return { id: String(contratoId), estado };

  await prisma.contrato.update({ where: { id: contratoId }, data: { estado } });
  await auditar(sesion, "CAMBIAR_ESTADO", "contrato", contratoId, {
    numero: actual.numero,
    de: actual.estado,
    a: estado,
  });

  return { id: String(contratoId), estado };
}

/* ------------------------------------------------------------------ */
/* Informes                                                            */
/* ------------------------------------------------------------------ */

const esquemaInforme = z.object({
  contratoId: z.string().trim().min(1, "Selecciona el contrato."),
  periodo: periodoISO,
  fechaDesde: fechaOpcionalISO,
  fechaHasta: fechaOpcionalISO,
  horasCertificadas: z.coerce.number().nonnegative().optional(),
  valorEjecutado: z.coerce.number().nonnegative().optional(),
  tipo: z.enum(["PARCIAL", "FINAL"]).default("PARCIAL"),
  descripcion: z.string().trim().max(2000).optional().default(""),
});

export interface EntradaInforme {
  contratoId: string;
  periodo: string;
  fechaDesde?: string;
  fechaHasta?: string;
  horasCertificadas?: number | string;
  valorEjecutado?: number | string;
  tipo?: "PARCIAL" | "FINAL";
  descripcion?: string;
}

export async function crearInforme(entrada: EntradaInforme): Promise<{ id: string; numero: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  const parsed = esquemaInforme.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const contratoId = Number(datos.contratoId);
  if (!Number.isInteger(contratoId) || contratoId <= 0) throw new Error("Contrato inválido.");

  const contrato = await prisma.contrato.findUnique({
    where: { id: contratoId },
    select: {
      id: true,
      contratistaId: true,
      estado: true,
      numero: true,
      valorTotal: true,
      fechaInicio: true,
      fechaFin: true,
    },
  });
  if (!contrato) throw new Error("El contrato no existe.");
  if (contrato.estado === "BORRADOR" || contrato.estado === "LIQUIDADO") {
    throw new Error("El contrato no está en ejecución.");
  }

  const repetido = await prisma.informe.findFirst({
    where: { contratoId, periodo: datos.periodo },
    select: { id: true },
  });
  if (repetido) throw new Error("Ya existe un informe de ese contrato para el mismo periodo.");

  const ultimo = await prisma.informe.findFirst({
    orderBy: { id: "desc" },
    select: { numero: true },
  });
  const numero = await siguienteNumero("INF", ultimo);

  const valorEjecutado = datos.valorEjecutado ?? null;
  // El % no se escribe: es el avance económico del periodo frente al valor
  // mensual pactado del contrato.
  const porcentajeEjecucion =
    valorEjecutado == null
      ? null
      : porcentajeDelPeriodo(
          valorEjecutado,
          Number(contrato.valorTotal),
          contrato.fechaInicio,
          contrato.fechaFin,
        );

  const creado = await prisma.informe.create({
    data: {
      numero,
      contratoId,
      contratistaId: contrato.contratistaId,
      periodo: datos.periodo,
      fechaDesde: datos.fechaDesde ?? null,
      fechaHasta: datos.fechaHasta ?? null,
      horasCertificadas: datos.horasCertificadas ?? null,
      valorEjecutado,
      porcentajeEjecucion,
      tipo: datos.tipo,
      descripcion: datos.descripcion || null,
      estado: "RADICADO",
    },
    select: { id: true, numero: true },
  });

  await auditar(sesion, "CREAR", "informe", creado.id, {
    numero,
    contrato: contrato.numero,
    periodo: datos.periodo,
  });

  return { id: String(creado.id), numero: creado.numero };
}

const numeroOpcional = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.coerce.number().nonnegative("El valor no puede ser negativo.").optional(),
);

const esquemaEdicionInforme = z.object({
  periodo: periodoISO,
  fechaDesde: fechaOpcionalISO,
  fechaHasta: fechaOpcionalISO,
  horasCertificadas: numeroOpcional,
  valorEjecutado: numeroOpcional,
  tipo: z.enum(["PARCIAL", "FINAL"]).default("PARCIAL"),
  descripcion: z.string().trim().max(2000).optional().default(""),
});

export interface EntradaEdicionInforme {
  periodo: string;
  fechaDesde?: string;
  fechaHasta?: string;
  horasCertificadas?: number | string;
  valorEjecutado?: number | string;
  tipo?: "PARCIAL" | "FINAL";
  descripcion?: string;
}

/** Corrección de los datos escritos de un informe ya radicado. */
export async function actualizarInforme(
  id: string,
  entrada: EntradaEdicionInforme,
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  const parsed = esquemaEdicionInforme.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const informeId = Number(id);
  if (!Number.isInteger(informeId) || informeId <= 0) throw new Error("Informe inválido.");

  const actual = await prisma.informe.findUnique({
    where: { id: informeId },
    select: {
      contratoId: true,
      numero: true,
      periodo: true,
      contrato: {
        select: { valorTotal: true, fechaInicio: true, fechaFin: true },
      },
    },
  });
  if (!actual) throw new Error("El informe no existe.");

  const repetido = await prisma.informe.findFirst({
    where: { contratoId: actual.contratoId, periodo: datos.periodo, NOT: { id: informeId } },
    select: { id: true },
  });
  if (repetido) throw new Error("Ya existe otro informe de ese contrato para el mismo periodo.");

  const valorEjecutado = datos.valorEjecutado ?? null;
  const porcentajeEjecucion =
    valorEjecutado == null
      ? null
      : porcentajeDelPeriodo(
          valorEjecutado,
          Number(actual.contrato.valorTotal),
          actual.contrato.fechaInicio,
          actual.contrato.fechaFin,
        );

  await prisma.informe.update({
    where: { id: informeId },
    data: {
      periodo: datos.periodo,
      fechaDesde: datos.fechaDesde ?? null,
      fechaHasta: datos.fechaHasta ?? null,
      horasCertificadas: datos.horasCertificadas ?? null,
      valorEjecutado,
      porcentajeEjecucion,
      tipo: datos.tipo,
      descripcion: datos.descripcion || null,
    },
  });

  await auditar(sesion, "ACTUALIZAR", "informe", informeId, {
    numero: actual.numero,
    periodoAnterior: actual.periodo,
    periodo: datos.periodo,
  });

  return { id: String(informeId) };
}

const ESTADOS_SOPORTE = ["PENDIENTE", "COHERENTE", "INCONSISTENTE"] as const;

const esquemaSoporteInforme = z.object({
  descripcion: z.string().trim().max(255).optional().default(""),
  fechaActividad: fechaOpcionalISO,
});

/** Corrige la descripción y la fecha de un anexo ya cargado. */
export async function actualizarSoporteInforme(
  id: string,
  entrada: { descripcion?: string; fechaActividad?: string },
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  const parsed = esquemaSoporteInforme.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const soporteId = Number(id);
  if (!Number.isInteger(soporteId) || soporteId <= 0) throw new Error("Anexo inválido.");

  const actual = await prisma.informeSoporte.findUnique({
    where: { id: soporteId },
    select: { informeId: true },
  });
  if (!actual) throw new Error("El anexo no existe.");

  await prisma.informeSoporte.update({
    where: { id: soporteId },
    data: {
      descripcion: datos.descripcion || null,
      fechaActividad: datos.fechaActividad ?? null,
    },
  });
  await auditar(sesion, "ACTUALIZAR", "informe_soporte", soporteId, {
    informeId: actual.informeId,
  });

  return { id: String(soporteId) };
}

/** Marca un anexo como coherente o inconsistente con lo declarado. */
export async function revisarSoporteInforme(
  id: string,
  estado: (typeof ESTADOS_SOPORTE)[number],
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  if (!ESTADOS_SOPORTE.includes(estado)) throw new Error("Estado inválido.");

  const soporteId = Number(id);
  if (!Number.isInteger(soporteId) || soporteId <= 0) throw new Error("Anexo inválido.");

  const actual = await prisma.informeSoporte.findUnique({
    where: { id: soporteId },
    select: { informeId: true },
  });
  if (!actual) throw new Error("El anexo no existe.");

  await prisma.informeSoporte.update({
    where: { id: soporteId },
    data: { iaValidado: estado },
  });
  await auditar(sesion, "REVISAR_SOPORTE", "informe_soporte", soporteId, {
    informeId: actual.informeId,
    estado,
  });

  return { id: String(soporteId) };
}

const ESTADOS_INFORME = ["BORRADOR", "RADICADO", "EN_REVISION", "VALIDADO", "RECHAZADO"] as const;

export async function cambiarEstadoInforme(
  id: string,
  estado: (typeof ESTADOS_INFORME)[number],
): Promise<{ id: string; estado: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  if (!ESTADOS_INFORME.includes(estado)) throw new Error("Estado inválido.");

  const informeId = Number(id);
  if (!Number.isInteger(informeId) || informeId <= 0) throw new Error("Informe inválido.");

  const actual = await prisma.informe.findUnique({
    where: { id: informeId },
    select: { estado: true, numero: true },
  });
  if (!actual) throw new Error("El informe no existe.");

  await prisma.informe.update({ where: { id: informeId }, data: { estado } });
  await auditar(sesion, "CAMBIAR_ESTADO", "informe", informeId, {
    numero: actual.numero,
    de: actual.estado,
    a: estado,
  });

  return { id: String(informeId), estado };
}

/* ------------------------------------------------------------------ */
/* Cuentas de cobro                                                    */
/* ------------------------------------------------------------------ */

/**
 * Valor que corresponde al periodo según la ejecución económica del informe.
 *
 * Si el informe trae valor ejecutado, ése manda. Si falta, se propone la
 * doceava parte del valor total (el precio mensual pactado), que es lo que el
 * contrato paga por un mes cumplido.
 */
function valorDelPeriodo(
  contrato: {
    valorTotal: unknown;
    fechaInicio: Date;
    fechaFin: Date;
  },
  informe: { valorEjecutado: unknown },
): number {
  const ejecutado = Number(informe.valorEjecutado ?? 0);
  if (Number.isFinite(ejecutado) && ejecutado > 0) return ejecutado;

  const mensual = valorMensualPactado(
    Number(contrato.valorTotal),
    contrato.fechaInicio,
    contrato.fechaFin,
  );
  return Math.round(mensual * 100) / 100;
}

export async function crearCuentaCobro(entrada: { informeId: string }): Promise<{
  id: string;
  numero: string;
}> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR"]);
  const informeId = Number(entrada?.informeId);
  if (!Number.isInteger(informeId) || informeId <= 0) throw new Error("Informe inválido.");

  const informe = await prisma.informe.findUnique({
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
      cuentasCobro: { select: { id: true } },
    },
  });
  if (!informe) throw new Error("El informe no existe.");
  if (informe.estado !== "VALIDADO") {
    throw new Error("Sólo se puede generar la cuenta de un informe validado.");
  }
  if (informe.cuentasCobro.length > 0) {
    throw new Error("Ese informe ya tiene una cuenta de cobro.");
  }

  const valor = valorDelPeriodo(informe.contrato, informe);
  const porcentaje = porcentajeDelPeriodo(
    valor,
    Number(informe.contrato.valorTotal),
    informe.contrato.fechaInicio,
    informe.contrato.fechaFin,
  );
  const ultimo = await prisma.cuentaCobro.findFirst({
    orderBy: { id: "desc" },
    select: { numero: true },
  });
  const numero = await siguienteNumero("CC", ultimo);

  const creada = await prisma.cuentaCobro.create({
    data: {
      numero,
      contratoId: informe.contratoId,
      informeId: informe.id,
      tipo: informe.tipo,
      valorCalculado: valor,
      porcentajeEjecucion: porcentaje,
      estado: "GENERADA",
    },
    select: { id: true, numero: true },
  });

  await auditar(sesion, "CREAR", "cuenta_cobro", creada.id, {
    numero,
    informe: informe.numero,
    valor,
    porcentaje,
  });

  return { id: String(creada.id), numero: creada.numero };
}

const ESTADOS_COBRO = [
  "GENERADA",
  "EN_REVISION",
  "APROBADA_SUPERVISOR",
  "VALIDADA",
  "PAGADA",
  "RECHAZADA",
] as const;

export async function cambiarEstadoCuenta(
  id: string,
  estado: (typeof ESTADOS_COBRO)[number],
): Promise<{ id: string; estado: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR"]);
  if (!ESTADOS_COBRO.includes(estado)) throw new Error("Estado inválido.");

  const cuentaId = Number(id);
  if (!Number.isInteger(cuentaId) || cuentaId <= 0) throw new Error("Cuenta inválida.");

  const actual = await prisma.cuentaCobro.findUnique({
    where: { id: cuentaId },
    select: { estado: true, numero: true },
  });
  if (!actual) throw new Error("La cuenta de cobro no existe.");

  await prisma.cuentaCobro.update({ where: { id: cuentaId }, data: { estado } });
  await auditar(sesion, "CAMBIAR_ESTADO", "cuenta_cobro", cuentaId, {
    numero: actual.numero,
    de: actual.estado,
    a: estado,
  });

  return { id: String(cuentaId), estado };
}

/* ------------------------------------------------------------------ */
/* Actas                                                               */
/* ------------------------------------------------------------------ */

const esquemaActa = z.object({
  cuentaCobroId: z.string().trim().min(1, "Selecciona la cuenta de cobro."),
  observaciones: z.string().trim().max(2000).optional().default(""),
});

/**
 * Genera el borrador del acta a partir de una cuenta de cobro real.
 *
 * No inventa cifras: el valor se toma de la ejecución económica del informe
 * (o del valor mensual pactado si aún no está diligenciada) y el porcentaje se
 * recalcula contra ese mismo valor. La cuenta de cobro se sincroniza para que
 * acta y cuenta muestren la misma cifra. La firma sigue siendo humana.
 */
export async function generarActaBorrador(entrada: {
  cuentaCobroId: string;
  observaciones?: string;
}): Promise<{ id: string; numero: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"]);
  const parsed = esquemaActa.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const cuentaId = Number(datos.cuentaCobroId);
  if (!Number.isInteger(cuentaId) || cuentaId <= 0) throw new Error("Cuenta inválida.");

  const cuenta = await prisma.cuentaCobro.findUnique({
    where: { id: cuentaId },
    include: {
      contrato: {
        include: {
          contratista: { select: { nombres: true, apellidos: true, documento: true } },
          supervisor: { select: { nombres: true, apellidos: true } },
        },
      },
      informe: { select: { numero: true, periodo: true, valorEjecutado: true } },
      actas: { select: { id: true, numero: true } },
    },
  });
  if (!cuenta) throw new Error("La cuenta de cobro no existe.");
  if (cuenta.actas.length > 0) {
    throw new Error(`Esa cuenta ya tiene el acta ${cuenta.actas[0]!.numero}.`);
  }

  const valor = valorDelPeriodo(cuenta.contrato, cuenta.informe);
  const porcentaje = porcentajeDelPeriodo(
    valor,
    Number(cuenta.contrato.valorTotal),
    cuenta.contrato.fechaInicio,
    cuenta.contrato.fechaFin,
  );

  // La cuenta pudo generarse antes de corregir el informe: se alinea con la
  // ejecución económica vigente para que el acta no certifique otra cifra.
  if (
    Number(cuenta.valorCalculado) !== valor ||
    Number(cuenta.porcentajeEjecucion) !== porcentaje
  ) {
    await prisma.cuentaCobro.update({
      where: { id: cuentaId },
      data: { valorCalculado: valor, porcentajeEjecucion: porcentaje },
    });
  }

  const contratista = `${cuenta.contrato.contratista.nombres} ${cuenta.contrato.contratista.apellidos}`;
  const supervisor = cuenta.contrato.supervisor
    ? `${cuenta.contrato.supervisor.nombres} ${cuenta.contrato.supervisor.apellidos}`
    : sesion.nombre;

  const ultima = await prisma.acta.findFirst({
    orderBy: { id: "desc" },
    select: { numero: true },
  });
  const numero = await siguienteNumero("ACTA", ultima);

  const contenido = [
    `ACTA DE SUPERVISIÓN ${numero}`,
    "",
    `Contrato: ${cuenta.contrato.numero}`,
    `Contratista: ${contratista} (C.C. ${cuenta.contrato.contratista.documento})`,
    `Informe: ${cuenta.informe.numero} · periodo ${cuenta.informe.periodo}`,
    `Supervisor: ${supervisor}`,
    "",
    `Valor del periodo: ${valor.toLocaleString("es-CO")} (${valorEnLetras(valor)})`,
    `Porcentaje de ejecución del periodo: ${porcentaje.toFixed(0)}%`,
    "",
    datos.observaciones ||
      "El contratista ejecutó las actividades pactadas y presentó los soportes del periodo.",
    "",
    "La presente acta se genera como borrador y requiere revisión y firma del supervisor.",
  ].join("\n");

  const creada = await prisma.acta.create({
    data: {
      numero,
      cuentaCobroId: cuenta.id,
      contratoId: cuenta.contratoId,
      supervisorId: sesion.usuarioId,
      contenido,
      porcentajeEjecucion: porcentaje,
      valorPagado: valor,
      valorLetras: valorEnLetras(valor),
      observaciones: datos.observaciones || null,
      observacionesSupervisor: datos.observaciones || null,
      estado: "GENERADA_IA",
      // El acta nace con su firmante natural: quien supervisa el contrato.
      firmas: {
        create: [
          {
            orden: 1,
            nombre: supervisor,
            cargo: "Supervisor del contrato",
            firmado: false,
          },
        ],
      },
    },
    select: { id: true, numero: true },
  });

  await auditar(sesion, "GENERAR_BORRADOR", "acta", creada.id, {
    numero,
    cuenta: cuenta.numero,
    valor,
  });

  return { id: String(creada.id), numero: creada.numero };
}

export async function firmarActa(id: string, comentario?: string): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "SUPERVISOR"]);
  const actaId = Number(id);
  if (!Number.isInteger(actaId) || actaId <= 0) throw new Error("Acta inválida.");

  const acta = await prisma.acta.findUnique({
    where: { id: actaId },
    select: { estado: true, numero: true },
  });
  if (!acta) throw new Error("El acta no existe.");
  if (acta.estado === "FIRMADA" || acta.estado === "ARCHIVADA") {
    throw new Error("El acta ya está firmada.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.acta.update({
      where: { id: actaId },
      data: { estado: "FIRMADA", supervisorId: sesion.usuarioId },
    });

    // La firma queda en el renglón del supervisor, no en el del gerente o el
    // jurídico: el acta puede tener varios firmantes y cada uno firma el suyo.
    const firma = await tx.actaFirma.findFirst({
      where: {
        actaId,
        firmado: false,
        OR: [{ nombre: sesion.nombre }, { cargo: { contains: "Supervisor" } }],
      },
      orderBy: { orden: "asc" },
    });

    if (firma) {
      await tx.actaFirma.update({
        where: { id: firma.id },
        data: { firmado: true, fechaFirma: new Date() },
      });
    } else {
      await tx.actaFirma.create({
        data: {
          actaId,
          orden: 1,
          nombre: sesion.nombre,
          cargo: "Supervisor del contrato",
          firmado: true,
          fechaFirma: new Date(),
        },
      });
    }

    await tx.actaValidacion.create({
      data: {
        actaId,
        rol: "SUPERVISOR",
        usuarioId: sesion.usuarioId,
        decision: "APRUEBA",
        comentario: comentario?.trim() || "Acta revisada y firmada.",
      },
    });
  });

  await auditar(sesion, "FIRMAR", "acta", actaId, { numero: acta.numero });

  return { id: String(actaId) };
}

export async function archivarActa(id: string): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "GERENCIA", "JURIDICO"]);
  const actaId = Number(id);
  if (!Number.isInteger(actaId) || actaId <= 0) throw new Error("Acta inválida.");

  const acta = await prisma.acta.findUnique({
    where: { id: actaId },
    select: { estado: true, numero: true },
  });
  if (!acta) throw new Error("El acta no existe.");
  if (acta.estado !== "FIRMADA") {
    throw new Error("Sólo se puede archivar un acta firmada.");
  }

  await prisma.acta.update({ where: { id: actaId }, data: { estado: "ARCHIVADA" } });
  await auditar(sesion, "ARCHIVAR", "acta", actaId, { numero: acta.numero });

  return { id: String(actaId) };
}

/* ------------------------------------------------------------------ */
/* Alertas                                                             */
/* ------------------------------------------------------------------ */

/**
 * Marca una alerta como atendida.
 *
 * Cualquier usuario con sesión puede reconocerla: la alerta avisa de algo que
 * ya pasó y el que la ve es quien sabe si sigue vigente. Queda en auditoría
 * para no perder quién la cerró.
 */
export async function atenderAlerta(id: string): Promise<{ id: string }> {
  const sesion = await exigirSesion();
  const alertaId = Number(id);
  if (!Number.isInteger(alertaId) || alertaId <= 0) throw new Error("Alerta inválida.");

  const alerta = await prisma.alerta.findUnique({
    where: { id: alertaId },
    select: { mensaje: true, atendida: true },
  });
  if (!alerta) throw new Error("La alerta no existe.");
  if (alerta.atendida) return { id: String(alertaId) };

  await prisma.alerta.update({ where: { id: alertaId }, data: { atendida: true } });
  await auditar(sesion, "ATENDER", "alerta", alertaId, { mensaje: alerta.mensaje });

  return { id: String(alertaId) };
}

/* ------------------------------------------------------------------ */
/* Radicaciones                                                        */
/* ------------------------------------------------------------------ */

const ROLES_RADICACION = ["ADMIN", "TALENTO_HUMANO", "SECRETARIA", "SUPERVISOR"] as const;

/**
 * Crea la radicación de una carpeta precontractual.
 *
 * La radicación nace con el checklist **del tipo de personal del contratista**
 * ya copiado a `checklist_evaluacion`: cada ítem queda en FALTA hasta que una
 * persona cargue y valide el documento. Así el expediente recién creado dice
 * la verdad (0 % y todos los requisitos pendientes) en lugar de aparecer
 * "completo" por no tener filas.
 */
export async function crearRadicacion(entrada: {
  contratistaId: string;
}): Promise<{ id: string; radicado: string }> {
  const sesion = await exigirSesion([...ROLES_RADICACION]);
  const parsed = z
    .object({ contratistaId: z.string().trim().min(1, "Selecciona el contratista.") })
    .safeParse(entrada);
  if (!parsed.success) primerError(parsed);

  const contratistaId = Number(parsed.data.contratistaId);
  if (!Number.isInteger(contratistaId) || contratistaId <= 0) {
    throw new Error("Contratista inválido.");
  }

  const contratista = await prisma.contratista.findUnique({
    where: { id: contratistaId },
    select: { id: true, estado: true, tipoPersonalId: true, nombres: true, apellidos: true },
  });
  if (!contratista) throw new Error("El contratista seleccionado no existe.");
  if (contratista.estado === "INACTIVO") {
    throw new Error("El contratista está inactivo; no se puede radicar su carpeta.");
  }

  const checklist = await prisma.checklist.findFirst({
    where: { tipoPersonalId: contratista.tipoPersonalId, activo: true },
    orderBy: { version: "desc" },
    select: { id: true, nombre: true, items: { select: { id: true }, orderBy: { orden: "asc" } } },
  });
  if (!checklist) {
    throw new Error(
      "No hay checklist activo para el tipo de personal del contratista. Configúralo antes de radicar.",
    );
  }
  if (checklist.items.length === 0) {
    throw new Error("El checklist del tipo de personal no tiene requisitos cargados.");
  }

  const ultimo = await prisma.radicacion.findFirst({
    orderBy: { id: "desc" },
    select: { radicado: true },
  });
  const radicado = await siguienteNumero("RAD", ultimo ? { numero: ultimo.radicado } : null, 4);

  const creado = await prisma.radicacion.create({
    data: {
      radicado,
      contratistaId,
      estado: "RADICADA",
      documentosDetectados: 0,
      evaluaciones: {
        create: {
          contratistaId,
          checklistId: checklist.id,
          evaluadoPor: sesion.usuarioId,
          porcentajeCumplimiento: 0,
          estado: "NO_CUMPLE",
          observaciones: "Radicación creada: pendiente de cargar y validar los documentos.",
          resultados: {
            create: checklist.items.map((item) => ({
              itemId: item.id,
              encontrado: false,
              estado: "FALTA",
              detalle: "Pendiente de validación",
            })),
          },
        },
      },
    },
    select: { id: true, radicado: true },
  });

  await auditar(sesion, "CREAR", "radicacion", creado.id, {
    radicado,
    contratista: `${contratista.nombres} ${contratista.apellidos}`.trim(),
    checklist: checklist.nombre,
  });

  return { id: String(creado.id), radicado: creado.radicado };
}

/**
 * Recalcula el porcentaje y el estado de la evaluación y de la radicación.
 *
 * Se hace después de cada validación porque el estado no es un campo que
 * alguien escriba a mano: es la consecuencia de cuántos requisitos obligatorios
 * quedaron aprobados.
 */
async function recalcularRadicacion(evaluacionId: number): Promise<void> {
  const evaluacion = await prisma.checklistEvaluacion.findUnique({
    where: { id: evaluacionId },
    select: {
      id: true,
      radicacionId: true,
      resultados: {
        select: { estado: true, item: { select: { obligatorio: true } } },
      },
      radicacion: { select: { estado: true } },
    },
  });
  if (!evaluacion || !evaluacion.radicacionId) return;

  const total = evaluacion.resultados.length;
  const validados = evaluacion.resultados.filter((r) => r.estado === "OK").length;
  const faltantes = evaluacion.resultados.filter(
    (r) => r.item.obligatorio && r.estado !== "OK",
  ).length;
  const porcentaje = total > 0 ? Math.round((validados / total) * 100) : 0;

  const estadoEvaluacion =
    faltantes === 0 ? "CUMPLE" : validados > 0 ? "CUMPLE_CON_OBSERVACIONES" : "NO_CUMPLE";
  // Una radicación aprobada no vuelve atrás por una edición posterior.
  const estadoRadicacion =
    evaluacion.radicacion?.estado === "APROBADA"
      ? "APROBADA"
      : faltantes > 0
        ? "CON_FALTANTES"
        : "COMPLETA";

  await prisma.$transaction([
    prisma.checklistEvaluacion.update({
      where: { id: evaluacionId },
      data: {
        porcentajeCumplimiento: porcentaje,
        estado: estadoEvaluacion,
      },
    }),
    prisma.radicacion.update({
      where: { id: evaluacion.radicacionId },
      data: { documentosDetectados: validados, estado: estadoRadicacion },
    }),
  ]);
}

const ESTADOS_DOC_RADICACION = ["VALIDADO", "PENDIENTE", "RECHAZADO"] as const;

/**
 * Validación humana de un renglón del checklist de la radicación.
 *
 * `VALIDADO` deja el requisito en OK; `RECHAZADO` lo deja ILEGIBLE (llegó pero
 * no sirve); `PENDIENTE` lo devuelve a FALTA. El estado de la radicación se
 * recalcula solo.
 */
export async function revisarDocumentoRadicacion(
  id: string,
  estado: (typeof ESTADOS_DOC_RADICACION)[number],
): Promise<{ id: string }> {
  const sesion = await exigirSesion([...ROLES_RADICACION]);
  if (!ESTADOS_DOC_RADICACION.includes(estado)) throw new Error("Estado inválido.");

  const resultadoId = Number(id);
  if (!Number.isInteger(resultadoId) || resultadoId <= 0) {
    throw new Error("Documento inválido.");
  }

  const fila = await prisma.checklistResultado.findUnique({
    where: { id: resultadoId },
    select: {
      id: true,
      evaluacionId: true,
      evaluacion: {
        select: { radicacion: { select: { id: true, estado: true, radicado: true } } },
      },
    },
  });
  if (!fila) throw new Error("El documento no existe en esta radicación.");
  if (fila.evaluacion.radicacion?.estado === "APROBADA") {
    throw new Error("La radicación ya está aprobada y no admite cambios.");
  }

  const Mapeo = {
    VALIDADO: { estado: "OK" as const, encontrado: true, detalle: null },
    RECHAZADO: { estado: "ILEGIBLE" as const, encontrado: false, detalle: "Rechazado por Talento Humano" },
    PENDIENTE: { estado: "FALTA" as const, encontrado: false, detalle: "Pendiente de validación" },
  }[estado];

  await prisma.checklistResultado.update({
    where: { id: resultadoId },
    data: Mapeo,
  });
  await recalcularRadicacion(fila.evaluacionId);

  await auditar(sesion, "REVISAR_DOCUMENTO", "radicacion_resultado", resultadoId, {
    radicado: fila.evaluacion.radicacion?.radicado ?? null,
    estado,
  });

  return { id: String(resultadoId) };
}

const ESTADOS_RADICACION = ["APROBADA", "DEVUELTA"] as const;

/**
 * Cierra la radicación: la aprueba (y habilita al contratista) o la devuelve
 * con observaciones.
 *
 * El servidor vuelve a contar los obligatorios pendientes: el botón
 * deshabilitado del navegador es una ayuda, no la regla.
 */
export async function cambiarEstadoRadicacion(
  id: string,
  estado: (typeof ESTADOS_RADICACION)[number],
  observaciones?: string,
): Promise<{ id: string; estado: string }> {
  const sesion = await exigirSesion([...ROLES_RADICACION]);
  if (!ESTADOS_RADICACION.includes(estado)) throw new Error("Estado inválido.");

  const radicacionId = Number(id);
  if (!Number.isInteger(radicacionId) || radicacionId <= 0) {
    throw new Error("Radicación inválida.");
  }

  const radicacion = await prisma.radicacion.findUnique({
    where: { id: radicacionId },
    select: {
      id: true,
      radicado: true,
      estado: true,
      contratistaId: true,
      evaluaciones: {
        orderBy: { creadoEn: "desc" },
        take: 1,
        select: {
          id: true,
          resultados: { select: { estado: true, item: { select: { obligatorio: true } } } },
        },
      },
    },
  });
  if (!radicacion) throw new Error("La radicación no existe.");

  const evaluacion = radicacion.evaluaciones[0];
  const obs = (observaciones ?? "").trim();

  if (estado === "APROBADA") {
    const faltantes = evaluacion
      ? evaluacion.resultados.filter((r) => r.item.obligatorio && r.estado !== "OK").length
      : 0;
    if (!evaluacion || faltantes > 0) {
      throw new Error(
        `No se puede aprobar: ${faltantes} requisito(s) obligatorio(s) siguen sin validar.`,
      );
    }
  }

  if (estado === "DEVUELTA" && obs.length < 5) {
    throw new Error("Escribe las observaciones de la devolución (mínimo 5 caracteres).");
  }

  await prisma.$transaction(async (tx) => {
    await tx.radicacion.update({ where: { id: radicacionId }, data: { estado } });

    if (evaluacion) {
      await tx.checklistEvaluacion.update({
        where: { id: evaluacion.id },
        data: {
          estado: estado === "APROBADA" ? "CUMPLE" : "NO_CUMPLE",
          ...(obs ? { observaciones: obs } : {}),
        },
      });
    }

    await tx.contratista.update({
      where: { id: radicacion.contratistaId },
      data: { estado: estado === "APROBADA" ? "APROBADO" : "EN_VERIFICACION" },
    });
  });

  await auditar(sesion, estado === "APROBADA" ? "APROBAR" : "DEVOLVER", "radicacion", radicacionId, {
    radicado: radicacion.radicado,
    de: radicacion.estado,
    a: estado,
    ...(obs ? { observaciones: obs } : {}),
  });

  return { id: String(radicacionId), estado };
}

/* ------------------------------------------------------------------ */
/* Checklists                                                          */
/* ------------------------------------------------------------------ */

const SECCIONES_CHECKLIST = [
  "REQUISITOS_MINIMOS",
  "DOCUMENTOS_CONTRACTUALES",
  "POR_ADICION",
] as const;

const esquemaItemChecklist = z.object({
  tipoPersonal: z.string().trim().min(2, "Selecciona el tipo de personal."),
  nombre: z.string().trim().min(3, "Escribe el nombre del requisito.").max(200),
  codigo: z.string().trim().min(2, "Escribe el clasificador del documento.").max(60),
  referencia: z.string().trim().max(20).optional().default(""),
  seccion: z.enum(SECCIONES_CHECKLIST).default("REQUISITOS_MINIMOS"),
  obligatorio: z.boolean().default(true),
  requiereVencimiento: z.boolean().default(false),
  vigenciaMeses: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.coerce.number().int().positive().optional(),
  ),
  aplicaA: z.string().trim().max(160).optional().default(""),
  resultadoEsperado: z.string().trim().max(200).optional().default(""),
});

export interface EntradaItemChecklist {
  tipoPersonal: string;
  nombre: string;
  codigo: string;
  referencia?: string;
  seccion?: (typeof SECCIONES_CHECKLIST)[number];
  obligatorio?: boolean;
  requiereVencimiento?: boolean;
  vigenciaMeses?: number | string;
  aplicaA?: string;
  resultadoEsperado?: string;
}

/**
 * Agrega un requisito al checklist activo de un tipo de personal.
 *
 * Si el perfil todavía no tiene checklist se crea uno nuevo; si ya lo tiene,
 * el ítem se agrega al final. A partir de ese momento, cada radicación nueva
 * de ese perfil nace con la fila adicional.
 */
export async function crearChecklistItem(
  entrada: EntradaItemChecklist,
): Promise<{ id: string; checklistId: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO"]);
  const parsed = esquemaItemChecklist.safeParse(entrada);
  if (!parsed.success) primerError(parsed);
  const datos = parsed.data;

  const tipo = await prisma.tipoPersonal.findUnique({
    where: { codigo: datos.tipoPersonal },
    select: {
      id: true,
      nombre: true,
      checklists: {
        where: { activo: true },
        orderBy: { version: "desc" },
        take: 1,
        select: { id: true, _count: { select: { items: true } } },
      },
    },
  });
  if (!tipo) throw new Error("El tipo de personal no existe.");

  const existente = tipo.checklists[0];

  const creado = await prisma.$transaction(async (tx) => {
    const checklistId =
      existente?.id ??
      (
        await tx.checklist.create({
          data: {
            tipoPersonalId: tipo.id,
            nombre: `Requisitos minimos - ${tipo.nombre}`,
            modalidad: "TODAS",
            version: 1,
            activo: true,
          },
          select: { id: true },
        })
      ).id;

    const orden = existente ? existente._count.items + 1 : 1;

    return tx.checklistItem.create({
      data: {
        checklistId,
        orden,
        referencia: datos.referencia || null,
        seccion: datos.seccion,
        nombre: datos.nombre,
        documentoEsperado: datos.codigo,
        obligatorio: datos.obligatorio,
        requiereVencimiento: datos.requiereVencimiento,
        vigenciaMeses: datos.requiereVencimiento ? (datos.vigenciaMeses ?? null) : null,
        aplicaA: datos.aplicaA || null,
        resultadoEsperado: datos.resultadoEsperado || null,
      },
      select: { id: true, checklistId: true },
    });
  });

  await auditar(sesion, "CREAR", "checklist_item", creado.id, {
    tipoPersonal: datos.tipoPersonal,
    nombre: datos.nombre,
    codigo: datos.codigo,
  });

  return { id: String(creado.id), checklistId: String(creado.checklistId) };
}

/* ------------------------------------------------------------------ */
/* Documentos                                                          */
/* ------------------------------------------------------------------ */

const ESTADOS_DOCUMENTO = ["PENDIENTE", "VALIDADO", "RECHAZADO"] as const;

/** Revisión humana de un documento del expediente. */
export async function revisarDocumentoContratista(
  id: string,
  estado: (typeof ESTADOS_DOCUMENTO)[number],
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO", "SUPERVISOR"]);
  if (!ESTADOS_DOCUMENTO.includes(estado)) throw new Error("Estado inválido.");

  const documentoId = Number(id);
  if (!Number.isInteger(documentoId) || documentoId <= 0) throw new Error("Documento inválido.");

  await prisma.contratistaDocumento.update({
    where: { id: documentoId },
    data: { estado },
  });
  await auditar(sesion, "REVISAR_DOCUMENTO", "contratista_documento", documentoId, { estado });

  return { id: String(documentoId) };
}

export async function revisarDocumentoContrato(
  id: string,
  estado: (typeof ESTADOS_DOCUMENTO)[number],
): Promise<{ id: string }> {
  const sesion = await exigirSesion(["ADMIN", "TALENTO_HUMANO", "SUPERVISOR", "JURIDICO"]);
  if (!ESTADOS_DOCUMENTO.includes(estado)) throw new Error("Estado inválido.");

  const documentoId = Number(id);
  if (!Number.isInteger(documentoId) || documentoId <= 0) throw new Error("Documento inválido.");

  await prisma.contratoDocumento.update({ where: { id: documentoId }, data: { estado } });
  await auditar(sesion, "REVISAR_DOCUMENTO", "contrato_documento", documentoId, { estado });

  return { id: String(documentoId) };
}
