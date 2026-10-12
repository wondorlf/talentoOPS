/**
 * Descarga del acta de liquidación en `.xlsx`.
 *
 *   GET /api/actas/[id]/excel
 *
 * El archivo se construye en el servidor con `lib/actas`, que es la misma
 * fuente que alimenta el PDF y la vista en pantalla, de modo que los tres
 * salen idénticos.
 */

import { NextResponse } from "next/server";
import { cargarDatosActa } from "@/lib/actas/datos";
import { construirExcelActa } from "@/lib/actas/excel";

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

  const buffer = await construirExcelActa(datos);
  const nombre = `${datos.tipo === "LIQUIDACION" ? "ACTA-FINAL" : "CERTIFICACION"}-${datos.numero}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}
