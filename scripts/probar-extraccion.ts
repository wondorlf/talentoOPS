/**
 * Humo: ¿`mammoth` extrae texto de un .docx real y `unpdf` de un .pdf real?
 *
 *   npx tsx scripts/probar-extraccion.ts
 */

import { readFileSync } from "node:fs";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

const DOCSX = "C:\\Users\\mono-\\Downloads\\db\\Requisitos mínimos .docx";
const PDF = "C:\\Users\\mono-\\Downloads\\Acta de Visita SEGUIMIENTO ESE HOSPITAL DE TAURAMENA.pdf";

async function main() {
  console.log("--- DOCX ---");
  try {
    const buffer = readFileSync(DOCSX);
    const { value } = await mammoth.extractRawText({ buffer });
    const limpio = value.replace(/\s+/g, " ").trim();
    console.log("caracteres:", limpio.length);
    console.log("muestra:", limpio.slice(0, 300));
  } catch (e) {
    console.error("FALLO docx:", (e as Error).message);
  }

  console.log("\n--- PDF ---");
  try {
    const buffer = readFileSync(PDF);
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { totalPages, text } = await extractText(pdf, { mergePages: true });
    const limpio = (text as string).replace(/\s+/g, " ").trim();
    console.log("páginas:", totalPages, "| caracteres:", limpio.length);
    console.log("muestra:", limpio.slice(0, 300));
    if (!limpio) console.log("=> PDF escaneado: sin capa de texto, necesita OCR");
  } catch (e) {
    console.error("FALLO pdf:", (e as Error).message);
  }
}

main();
