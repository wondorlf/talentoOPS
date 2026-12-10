/**
 * Exportación CSV para las listas del panel.
 *
 * Se genera en el navegador con los datos que la persona ya tiene en pantalla:
 * el archivo contiene exactamente lo que ve, no una consulta distinta que
 * podría incluir filas que no le corresponden.
 *
 * Se usa `;` como separador y BOM UTF-8 porque es lo que Excel en español abre
 * sin preguntar nada.
 */

export type CeldaCsv = string | number | null | undefined;

function celda(valor: CeldaCsv): string {
  if (valor === null || valor === undefined) return "";
  const texto = String(valor);
  return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** Descarga un CSV con encabezados y filas. */
export function descargarCsv(
  nombre: string,
  encabezados: string[],
  filas: CeldaCsv[][],
): void {
  const lineas = [encabezados, ...filas].map((fila) => fila.map(celda).join(";"));
  const contenido = `\uFEFF${lineas.join("\r\n")}\r\n`;
  const blob = new Blob([contenido], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre.endsWith(".csv") ? nombre : `${nombre}.csv`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}
