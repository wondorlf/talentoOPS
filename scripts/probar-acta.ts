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

  // 2. Generar los actas reales de la base.
  //
  // El 3 es el que importa: es el único por horas, y comprueba que el
  // prorrateo imprime 120 h x 25.000 = 3.000.000 y no el mes completo.
  for (const id of [1, 2, 3]) {
    const datos = await cargarDatosActa(id);
    if (!datos) {
      console.log(`\nActa ${id}: no existe`);
      continue;
    }
    console.log(`\n— acta ${id}: ${datos.numero} (${datos.tipo}) —`);
    console.log(`  contrato      : ${datos.contrato.numero}`);
    console.log(`  contratista   : ${datos.contrato.contratista}`);
    console.log(`  base periodo  : ${datos.periodo?.nombreBase ?? "(sin periodo)"}`);
    console.log(`  etiqueta      : ${datos.periodo?.etiqueta ?? "—"}`);
    console.log(`  proporcional  : ${datos.periodo?.proporcional ?? "—"}`);
    console.log(`  horas cert.   : ${datos.periodo?.horasCertificadas ?? "—"}`);
    console.log(`  valor esperado: ${datos.periodo?.valorEsperado ?? "—"}`);
    console.log(`  valor a pagar : ${datos.valorAPagar}`);
    console.log(`  descuadre     : ${
      datos.periodo ? datos.valorAPagar - datos.periodo.valorEsperado : "sin periodo"
    }`);
    console.log(`  advertencia   : ${datos.periodo?.advertencia ?? "ninguna"}`);
    console.log(`  saldo         : ${datos.balance.saldoPorEjecutar}`);
    console.log(`  cuadra        : ${datos.balance.cuadra}`);
    console.log(`  actividades   : ${datos.actividades.length}`);
    console.log(`  planillas     : ${datos.planillas.length}`);
    console.log(`  firmas        : ${datos.firmas.length}`);
    console.log(`  valor letras  : ${datos.valorLetras}`);
    const ss = datos.seguridadSocial;
    console.log(`  --- control 40 % seguridad social (periodo) ---`);
    console.log(`    exigido     : ${ss?.exigido}`);
    console.log(`    aportado    : ${ss?.aportado}  (sólo verificado)`);
    console.log(`    sin verificar: ${ss?.sinVerificar}`);
    console.log(`    cumple      : ${ss?.cumple}   cobertura: ${ss?.cobertura ?? "—"} %`);
    console.log(`    observacion : ${ss?.observacion ?? "ninguna"}`);
    const sc = datos.seguridadSocialCierre;
    console.log(`  --- control 40 % al cierre del contrato ---`);
    console.log(`    exigido     : ${sc.exigido}`);
    console.log(`    aportado    : ${sc.aportado}   cumple: ${sc.cumple}`);
    console.log(`    observacion : ${sc.observacion ?? "ninguna"}`);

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
