/**
 * Subida de un documento original.
 *
 *   POST /api/documentos   (multipart/form-data)
 *     archivo       File        el Word o PDF tal como lo entregó el área
 *     destino       "contrato" | "contratista"
 *     id            number      contratoId o contratistaId
 *     codigo        string?     forzar el requisito del checklist (opcional)
 *
 * Devuelve el registro creado **junto con lo que el sistema encontró**: el
 * número de contrato detectado, los campos extraídos, la clasificación y el
 * contrato candidato. Nada de eso se da por bueno; el cliente lo muestra para
 * que una persona confirme o corrija.
 *
 * El original se guarda antes de cualquier análisis. Si el análisis falla, el
 * archivo ya está a salvo y sólo se devuelve la advertencia: no se le pide a
 * nadie que suba de nuevo un documento por un fallo de lectura.
 */

import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/data/prisma";
import {
  extensionDe,
  FORMATOS_ADMITIDOS,
  guardarArchivo,
  nombreLimpio,
} from "@/lib/documentos/almacen";
import { procesarDocumento, type EstadoProcesado } from "@/lib/documentos/pipeline";
import { errorApi, leerSesion } from "@/lib/sesion";

export const runtime = "nodejs";

const ROLES_ANEXO = ["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"] as const;

export async function POST(req: Request) {
  // Los anexos traen cédulas, planillas y datos de salud: sin sesión no hay
  // descarga ni consulta de ningún documento.
  const sesion = await leerSesion();
  if (!sesion) return errorApi("Sesión requerida para subir documentos.", 401);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return errorApi("Se esperaba un formulario multipart/form-data.");
  }

  const archivo = form.get("archivo");
  if (!(archivo instanceof File)) return errorApi("Falta el campo 'archivo'.");

  const destino = form.get("destino");
  if (destino !== "contrato" && destino !== "contratista" && destino !== "informe") {
    return errorApi("El campo 'destino' debe ser 'contrato', 'contratista' o 'informe'.");
  }

  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return errorApi("Identificador de registro inválido.");

  // Se lee todo en memoria: 25 MB de máximo y red local, no compensa
  // implementar streaming.
  let buffer: Buffer;
  try {
    buffer = Buffer.from(await archivo.arrayBuffer());
  } catch {
    return errorApi("No se pudo leer el archivo enviado.");
  }

  if (destino === "informe") {
    return guardarAnexoInforme({ sesion, form, id, buffer, nombre: archivo.name });
  }

  const codigoForzado = typeof form.get("codigo") === "string" ? String(form.get("codigo")) : null;
  const documentoId = Number(form.get("documentoId"));

  let procesado;
  try {
    procesado = await procesarDocumento(buffer, archivo.name || "documento");
  } catch (e) {
    return errorApi(`No se pudo procesar el archivo: ${(e as Error).message}`);
  }

  const { guardado, clasificacion, campos, confianza, candidato, estado } = procesado;
  const codigo = codigoForzado || clasificacion.codigo;

  // El candidato se guarda sólo si apunta al mismo contrato al que se subió.
  // Si apunta a otro, eso es un dato para la revisión, no algo que se
  // resuelva en silencio.
  const coincide = candidato && destino === "contrato" && candidato.contratoId === id;
  const advertencia = candidato && destino === "contrato" && !coincide
    ? `El número de contrato del documento (${campos.numeroContrato?.numero}) parece corresponder al contrato ` +
      `${candidato.numero}, no al que se está subiendo. Revisa antes de confirmar.`
    : procesado.advertencia;

  try {
    if (destino === "contrato") {
      const existe = await prisma.contrato.findUnique({ where: { id }, select: { id: true } });
      if (!existe) return errorApi("Contrato no encontrado.", 404);

      const datos = {
        tipoDocumento: clasificacion.tipo,
        archivoUrl: guardado.relativo,
        nombreOriginal: procesado.nombreOriginal,
        mimeType: procesado.mimeType,
        tamanoBytes: guardado.bytes,
        hashSha256: guardado.hash,
        textoExtraido: procesado.texto.texto || null,
        iaConfianza: confianza,
        camposDetectados: campos as unknown as Prisma.InputJsonValue,
        numeroContrato: campos.numeroContrato?.numero ?? null,
        vinculoConfirmado: Boolean(coincide),
        estado: estado as EstadoProcesado,
      };

      // Reemplazar conserva el requisito y el tipo que ya tenía el documento:
      // se está corrigiendo el archivo, no creando otro requisito.
      if (Number.isInteger(documentoId) && documentoId > 0) {
        const previo = await prisma.contratoDocumento.findUnique({
          where: { id: documentoId },
          select: { contratoId: true, codigoChecklist: true, tipoDocumento: true },
        });
        if (!previo || previo.contratoId !== id) {
          return errorApi("El documento no pertenece a este contrato.", 404);
        }
        const registro = await prisma.contratoDocumento.update({
          where: { id: documentoId },
          data: {
            ...datos,
            codigoChecklist: codigoForzado ?? previo.codigoChecklist ?? codigo,
            tipoDocumento: previo.tipoDocumento,
          },
        });
        await auditarDocumento(sesion.usuarioId, "REEMPLAZAR_DOCUMENTO", "contrato_documento", documentoId);
        return NextResponse.json({ ok: true, registro: serializar(registro), advertencia, candidato });
      }

      const registro = await prisma.contratoDocumento.create({
        data: { contratoId: id, codigoChecklist: codigo, ...datos },
      });
      return NextResponse.json({ ok: true, registro: serializar(registro), advertencia, candidato });
    }

    const existe = await prisma.contratista.findUnique({ where: { id }, select: { id: true } });
    if (!existe) return errorApi("Contratista no encontrado.", 404);

    const datos = {
      tipoDocumento: clasificacion.tipo,
      archivoUrl: guardado.relativo,
      fechaExpedicion: campos.fecha ? new Date(campos.fecha) : null,
      iaConfianza: confianza,
      iaTextoExtraido: procesado.texto.texto || null,
      camposDetectados: campos as unknown as Prisma.InputJsonValue,
      origenTexto: "NATIVO" as const,
      estado: estado as EstadoProcesado,
      nombreOriginal: procesado.nombreOriginal,
      mimeType: procesado.mimeType,
      tamanoBytes: guardado.bytes,
      hashSha256: guardado.hash,
    };

    if (Number.isInteger(documentoId) && documentoId > 0) {
      const previo = await prisma.contratistaDocumento.findUnique({
        where: { id: documentoId },
        select: { contratistaId: true, tipoDocumento: true },
      });
      if (!previo || previo.contratistaId !== id) {
        return errorApi("El documento no pertenece a este contratista.", 404);
      }
      const registro = await prisma.contratistaDocumento.update({
        where: { id: documentoId },
        data: { ...datos, tipoDocumento: previo.tipoDocumento },
      });
      await auditarDocumento(sesion.usuarioId, "REEMPLAZAR_DOCUMENTO", "contratista_documento", documentoId);
      return NextResponse.json({ ok: true, registro, advertencia, candidato });
    }

    const registro = await prisma.contratistaDocumento.create({
      data: { contratistaId: id, ...datos },
    });
    return NextResponse.json({ ok: true, registro, advertencia, candidato });
  } catch (e) {
    return errorApi(`No se pudo guardar el registro: ${(e as Error).message}`, 500);
  }
}

async function guardarAnexoInforme({
  sesion,
  form,
  id,
  buffer,
  nombre,
}: {
  sesion: { usuarioId: number; roles: string[] };
  form: FormData;
  id: number;
  buffer: Buffer;
  nombre: string;
}) {
  if (!ROLES_ANEXO.some((r) => sesion.roles.includes(r))) {
    return errorApi("No tienes permiso para cargar anexos de informes.", 403);
  }

  const informe = await prisma.informe.findUnique({
    where: { id },
    select: { id: true, numero: true },
  });
  if (!informe) return errorApi("Informe no encontrado.", 404);

  let guardado;
  try {
    guardado = await guardarArchivo(buffer, nombre || "anexo");
  } catch (e) {
    return errorApi((e as Error).message);
  }

  const nombreOriginal = nombreLimpio(nombre || "anexo");
  const extension = extensionDe(nombreOriginal);
  const mimeType = extension ? FORMATOS_ADMITIDOS[extension] : "application/octet-stream";

  const descripcion = typeof form.get("descripcion") === "string"
    ? String(form.get("descripcion")).trim().slice(0, 255)
    : "";
  const fechaTexto = typeof form.get("fechaActividad") === "string"
    ? String(form.get("fechaActividad"))
    : "";
  if (fechaTexto && !/^\d{4}-\d{2}-\d{2}$/.test(fechaTexto)) {
    return errorApi("La fecha del anexo debe tener el formato AAAA-MM-DD.");
  }
  const fechaActividad = fechaTexto ? new Date(`${fechaTexto}T00:00:00`) : null;

  const datos = {
    archivoUrl: guardado.relativo,
    nombreOriginal,
    mimeType,
    tamanoBytes: guardado.bytes,
    hashSha256: guardado.hash,
    iaValidado: "PENDIENTE" as const,
  };

  const soporteId = Number(form.get("soporteId"));
  const reemplazo = Number.isInteger(soporteId) && soporteId > 0;

  try {
    if (reemplazo) {
      const previo = await prisma.informeSoporte.findUnique({
        where: { id: soporteId },
        select: { informeId: true },
      });
      if (!previo || previo.informeId !== id) {
        return errorApi("El anexo no pertenece a este informe.", 404);
      }
      const registro = await prisma.informeSoporte.update({
        where: { id: soporteId },
        data: {
          ...datos,
          // Al reemplazar sólo el archivo se conserva lo que ya estaba
          // escrito; la descripción y la fecha sólo cambian si vienen.
          ...(form.has("descripcion") ? { descripcion: descripcion || null } : {}),
          ...(form.has("fechaActividad") ? { fechaActividad } : {}),
        },
      });
      await auditarDocumento(sesion.usuarioId, "REEMPLAZAR_ANEXO", "informe_soporte", soporteId);
      return NextResponse.json({
        ok: true,
        soporte: {
          id: registro.id,
          descripcion: registro.descripcion ?? "",
          nombreArchivo: registro.nombreOriginal ?? nombreOriginal,
          bytes: registro.tamanoBytes ?? guardado.bytes,
        },
      });
    }

    const registro = await prisma.informeSoporte.create({
      data: { informeId: id, ...datos, descripcion: descripcion || null, fechaActividad },
    });
    await auditarDocumento(sesion.usuarioId, "CREAR_ANEXO", "informe_soporte", registro.id);
    return NextResponse.json({
      ok: true,
      soporte: {
        id: registro.id,
        descripcion: registro.descripcion ?? "",
        nombreArchivo: registro.nombreOriginal ?? nombreOriginal,
        bytes: registro.tamanoBytes ?? guardado.bytes,
      },
    });
  } catch (e) {
    return errorApi(`No se pudo guardar el anexo: ${(e as Error).message}`, 500);
  }
}

async function auditarDocumento(
  usuarioId: number,
  accion: string,
  entidad: string,
  entidadId: number,
) {
  try {
    await prisma.auditoria.create({
      data: { usuarioId, accion, entidad, entidadId },
    });
  } catch {
    // La auditoría no debe tumbar la operación de negocio.
  }
}

function serializar(r: {
  id: number;
  codigoChecklist: string | null;
  tipoDocumento: string;
  nombreOriginal: string;
  tamanoBytes: number;
  estado: string;
  numeroContrato: string | null;
  vinculoConfirmado: boolean;
}) {
  return {
    id: r.id,
    codigo: r.codigoChecklist,
    tipo: r.tipoDocumento,
    nombreOriginal: r.nombreOriginal,
    bytes: r.tamanoBytes,
    estado: r.estado,
    numeroContrato: r.numeroContrato,
    vinculoConfirmado: r.vinculoConfirmado,
  };
}
