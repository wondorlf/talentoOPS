/**
 * Descarga del original.
 *
 *   GET /api/documentos/contrato/[id]/archivo
 *   GET /api/documentos/contratista/[id]/archivo
 *
 * Los archivos **no** están en `public/`: se sirven sólo aquí, con sesión.
 * Cédulas, planillas y contratos de personas no deben quedar servidos como
 * estáticos a la vista de cualquiera que adivine una URL.
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/data/prisma";
import { leerArchivo } from "@/lib/documentos/almacen";
import { errorApi, leerSesion } from "@/lib/sesion";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ destino: string; id: string }> },
) {
  const sesion = await leerSesion();
  if (!sesion) return errorApi("Sesión requerida.", 401);

  const { destino, id: idTexto } = await params;
  const id = Number(idTexto);
  if (!Number.isInteger(id) || id <= 0) return errorApi("Identificador inválido.");
  if (destino !== "contrato" && destino !== "contratista") {
    return errorApi("Destino inválido.");
  }

  const registro =
    destino === "contrato"
      ? await prisma.contratoDocumento.findUnique({
          where: { id },
          select: { archivoUrl: true, nombreOriginal: true, mimeType: true },
        })
      : await prisma.contratistaDocumento.findUnique({
          where: { id },
          select: { archivoUrl: true, nombreOriginal: true, mimeType: true },
        });

  if (!registro) return errorApi("Documento no encontrado.", 404);

  let buffer: Buffer;
  try {
    buffer = await leerArchivo(registro.archivoUrl);
  } catch {
    // El registro existe pero el archivo no: es el caso que hay que poder
    // diagnosticar, no devolver un 404 genérico.
    return errorApi(
      "El registro existe pero el archivo original no está en el disco del servidor. " +
        "Verifica la carpeta storage/documentos y las copias de seguridad.",
      404,
    );
  }

  const nombre = registro.nombreOriginal || "documento";
  const ascii = nombre.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": registro.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
