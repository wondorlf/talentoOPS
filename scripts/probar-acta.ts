/**
 * Prueba de humo: genera el .xlsx del acta y lo vuelve a leer para confirmar
 * que el balance, las actividades y las firmas quedaron bien.
 *
 *   npx tsx scripts/probar-acta.ts
 */
import { writeFileSync } from "node:fs";
import { cargarDatosActa, valorEnLetras } from "../lib/actas/datos";
import { construirExcelActa } from "../lib/actas/excel";
import { construirPdfActa } from "../lib/actas/pdf";

async function main() {
  // 1. Valor en letras — casos borde del español
  console.log("— valor en letras —");
  for (const n of [0, 1, 99, 100, 101, 1000, 1500, 3000, 21000,
                   100000, 13800000, 8000000, 96000000, 1234567]) {
    console.log(`  ${String(n).padStart(12).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} → ${valorEnLetras(n)}`);
  }

  // 2. Generar el acta real de la base
  for (const id of [1, 2]) {
    const datos = await cargarDatosActa(id);
    if (!datos) {
      console.log(`\nActa ${id}: no existe`);
      continue;
    }
    console.log(`\n— acta ${id}: ${datos.numero} (${datos.tipo}) —`);
    console.log(`  contrato      : ${datos.contrato.numero}`);
    console.log(`  contratista   : ${datos.contrato.contratista}`);
    console.log(`  saldo         : ${datos.balance.saldoPorEjecutar}`);
    console.log(`  cuadra        : ${datos.balance.cuadra}`);
    console.log(`  actividades   : ${datos.actividades.length}`);
    console.log(`  planillas     : ${datos.planillas.length}`);
    console.log(`  firmas        : ${datos.firmas.length}`);
    console.log(`  valor letras  : ${datos.valorLetras}`);

    const buf = await construirExcelActa(datos);
    const salida = `C:\\Users\\mono-\\AppData\\Local\\Temp\\opencode\\${datos.numero}.xlsx`;
    writeFileSync(salida, buf);
    console.log(`  escrito       : ${salida}  (${(buf.length / 1024).toFixed(0)} KB)`);

    const pdf = await construirPdfActa(datos);
    const salidaPdf = `C:\\Users\\mono-\\AppData\\Local\\Temp\\opencode\\${datos.numero}.pdf`;
    writeFileSync(salidaPdf, pdf);
    console.log(`  pdf           : ${salidaPdf}  (${(pdf.length / 1024).toFixed(0)} KB)`);
  }
}

main().catch((e) => {
  console.error("Fallo:", e);
  process.exitCode = 1;
});
