/**
 * Humo del extractor contra los documentos reales del hospital.
 *
 * Los .txt de entrada son volcados de los PDF/Word originales hechos con
 * pypdf, así que traen los `|` de las tablas: justamente el caso difícil.
 *
 *   npx tsx scripts/probar-extractor.ts
 */

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { extraerCampos } from "../lib/documentos/extraer";

const CARPETA = "C:\\Users\\mono-\\AppData\\Local\\Temp\\opencode\\extraccion2";

const ESPERADO: Record<
  string,
  { numero?: string; valor?: number; contratista?: string; meses?: number; dias?: number }
> = {
  "acta_inicio_019_med.txt": { numero: "019", valor: 46800000, contratista: "LUIS MIGUEL ROMERO NIÑO", meses: 6 },
  "acta_inicio_056.txt": { numero: "056", valor: 13680000, contratista: "MARIA JOSE VALENCIA PERILLA", meses: 6 },
  "acta_inicio_098_sum.txt": { numero: "098", valor: 10000000, dias: 20 },
  "liquidacion_338.txt": { numero: "338", valor: 13800000, meses: 2 },
  "liquidacion_373.txt": { numero: "374" },
  "lista_chequeo.txt": {},
};

function main() {
  let aciertos = 0;
  let fallos = 0;

  for (const archivo of readdirSync(CARPETA).filter((f) => f.endsWith(".txt"))) {
    const texto = readFileSync(path.join(CARPETA, archivo), "utf8");
    if (texto.trim().length < 50) {
      console.log(`\n--- ${archivo} --- (muy corto, se omite)`);
      continue;
    }

    const c = extraerCampos(texto);
    const e = ESPERADO[archivo] ?? {};

    console.log(`\n--- ${archivo} ---`);
    console.log("  numero:", c.numeroContrato
      ? `${c.numeroContrato.numero} (año ${c.numeroContrato.anio ?? "?"}, conf ${c.numeroContrato.confianza})`
      : "NO ENCONTRADO");
    console.log("  contratante:", c.contratante ?? "-");
    console.log("  contratista:", c.contratista ?? "-");
    console.log("  supervisor:", c.supervisor ?? "-");
    console.log("  valor:", c.valorContrato ?? "-");
    console.log("  plazo:", c.plazoTexto ?? "-", `→ ${c.plazoMeses ?? "-"} meses / ${c.plazoDias ?? "-"} días`);
    console.log("  fecha:", c.fecha ?? "-");
    console.log("  cc:", c.documentoContratista ?? "-");
    console.log("  hallazgos:", c.hallazgos.length);

    const revisar: string[] = [];
    const comprobar = (ok: boolean, esperado: string) => {
      if (ok) aciertos++;
      else {
        fallos++;
        revisar.push(esperado);
      }
    };

    if (e.numero !== undefined) comprobar(c.numeroContrato?.digitos === e.numero, `numero esperado ${e.numero}`);
    if (e.valor !== undefined) comprobar(c.valorContrato === e.valor, `valor esperado ${e.valor}`);
    if (e.contratista !== undefined) {
      comprobar((c.contratista ?? "").includes(e.contratista), `contratista esperado "${e.contratista}"`);
    }
    if (e.meses !== undefined) comprobar(c.plazoMeses === e.meses, `meses esperados ${e.meses}`);
    if (e.dias !== undefined) comprobar(c.plazoDias === e.dias, `días esperados ${e.dias}`);
    if (revisar.length) console.log("  !! FALLA:", revisar.join(" · "));
  }

  console.log(`\n========================================`);
  console.log(`aciertos: ${aciertos}   fallos: ${fallos}`);
}

main();
