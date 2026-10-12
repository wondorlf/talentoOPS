/**
 * Descarga del acta de liquidación en PDF.
 *
 *   GET /api/actas/[id]/pdf
 *
 * Se arma en el servidor con `@react-pdf/renderer`, usando la misma fuente de
 * datos que el `.xlsx` y la vista en pantalla.
 */

import { NextResponse } from "next/server";
import { cargarDatosActa } from "@/lib/actas/datos";
import { construirPdfActa } from "@/lib/actas/pdf";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const actaId = Number(id);
  if (!Number.isInteger(actaId) || actaId <= 0) {
    return NextResponse.json({ error: "Identificador de acta inválido." }, { status: 400 });
  }

  const datos = await cargarDatosActa(actaId);
  if (!datos) {
    return NextResponse.json({ error: "Acta no encontrada." }, { status: 404 });
  }

  const pdf = await construirPdfActa(datos);
  const nombre = `${datos.tipo === "LIQUIDACION" ? "ACTA-FINAL" : "CERTIFICACION"}-${datos.numero}.pdf`;

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
