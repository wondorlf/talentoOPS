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
import { FORMATOS_ADMITIDOS, leerArchivo } from "@/lib/documentos/almacen";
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
  if (destino !== "contrato" && destino !== "contratista" && destino !== "informe") {
    return errorApi("Destino inválido.");
  }

  let archivoUrl: string;
  let nombre: string;
  let mimeType: string | null;

  if (destino === "informe") {
    const soporte = await prisma.informeSoporte.findUnique({
      where: { id },
      select: {
        archivoUrl: true,
        nombreOriginal: true,
        mimeType: true,
        descripcion: true,
      },
    });
    if (!soporte) return errorApi("Anexo no encontrado.", 404);
    archivoUrl = soporte.archivoUrl;
    nombre = soporte.nombreOriginal ?? soporte.descripcion ?? nombreDesdeRuta(archivoUrl);
    mimeType = soporte.mimeType;
    // Los anexos anteriores a la columna de nombre sólo tienen descripción:
    // si no trae extensión, se la devuelve la ruta guardada.
    if (!/\.[a-z0-9]{2,5}$/i.test(nombre)) nombre += extensionDeRuta(archivoUrl);
  } else {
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
    archivoUrl = registro.archivoUrl;
    nombre = registro.nombreOriginal || "documento";
    mimeType = registro.mimeType;
  }

  let buffer: Buffer;
  try {
    buffer = await leerArchivo(archivoUrl);
  } catch {
    // El registro existe pero el archivo no: es el caso que hay que poder
    // diagnosticar, no devolver un 404 genérico.
    return errorApi(
      "El registro existe pero el archivo original no está en el disco del servidor. " +
        "Verifica la carpeta storage/documentos y las copias de seguridad.",
      404,
    );
  }

  const ascii = nombre.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  const tipo = mimeType || FORMATOS_ADMITIDOS[extensionDeRuta(archivoUrl)] || "application/octet-stream";

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": tipo,
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(nombre)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function extensionDeRuta(ruta: string): string {
  const punto = ruta.lastIndexOf(".");
  return punto >= 0 ? ruta.slice(punto).toLowerCase() : "";
}

function nombreDesdeRuta(ruta: string): string {
  return ruta.split("/").pop() || "anexo";
}
