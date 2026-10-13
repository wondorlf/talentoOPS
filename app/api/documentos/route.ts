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
import { procesarDocumento, type EstadoProcesado } from "@/lib/documentos/pipeline";
import { errorApi, leerSesion } from "@/lib/sesion";

export const runtime = "nodejs";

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
  if (destino !== "contrato" && destino !== "contratista") {
    return errorApi("El campo 'destino' debe ser 'contrato' o 'contratista'.");
  }

  const id = Number(form.get("id"));
  if (!Number.isInteger(id) || id <= 0) return errorApi("Identificador de registro inválido.");

  const codigoForzado = typeof form.get("codigo") === "string" ? String(form.get("codigo")) : null;

  // Se lee todo en memoria: 25 MB de máximo y red local, no compensa
  // implementar streaming.
  let buffer: Buffer;
  try {
    buffer = Buffer.from(await archivo.arrayBuffer());
  } catch {
    return errorApi("No se pudo leer el archivo enviado.");
  }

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

      const registro = await prisma.contratoDocumento.create({
        data: {
          contratoId: id,
          codigoChecklist: codigo,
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
        },
      });
      return NextResponse.json({ ok: true, registro: serializar(registro), advertencia, candidato });
    }

    const existe = await prisma.contratista.findUnique({ where: { id }, select: { id: true } });
    if (!existe) return errorApi("Contratista no encontrado.", 404);

    const registro = await prisma.contratistaDocumento.create({
      data: {
        contratistaId: id,
        tipoDocumento: clasificacion.tipo,
        archivoUrl: guardado.relativo,
        fechaExpedicion: campos.fecha ? new Date(campos.fecha) : null,
        iaConfianza: confianza,
        iaTextoExtraido: procesado.texto.texto || null,
        camposDetectados: campos as unknown as Prisma.InputJsonValue,
        origenTexto: "NATIVO",
        estado: estado as EstadoProcesado,
        nombreOriginal: procesado.nombreOriginal,
        mimeType: procesado.mimeType,
        tamanoBytes: guardado.bytes,
        hashSha256: guardado.hash,
      },
    });
    return NextResponse.json({ ok: true, registro, advertencia, candidato });
  } catch (e) {
    return errorApi(`No se pudo guardar el registro: ${(e as Error).message}`, 500);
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
