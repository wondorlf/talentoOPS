/**
 * Verifica que el periodo del acta respete la base del contrato.
 *
 *   npx tsx scripts/probar-periodo.ts
 *
 * Comprueba las tres bases con los datos sembrados:
 *   OPS-2026-001 CALENDARIO   2026-09   01/09 -> 30/09
 *   OPS-2026-004 CORTE        2026-09   10/09 -> 09/10
 *   OPS-2026-002 HORAS        2026-10   01/10 -> 31/10, 120 h de 960
 */

import { prisma } from "../lib/data/prisma";
import { cargarDatosActa } from "../lib/actas/datos";
import { fechasPeriodo, valorPeriodo, mesesDeContrato } from "../lib/actas/periodo";
import type { BasePeriodo } from "../lib/actas/periodo";

const dia = (d: Date) =>
  `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;

async function main() {
  let fallos = 0;
  const comprobar = (ok: boolean, que: string) => {
    if (!ok) {
      fallos++;
      console.log(`   !! FALLA: ${que}`);
    }
  };

  /* --- 1. fechas calculadas por base --- */
  console.log("\n=== fechasPeriodo ===");
  const casos: Array<[BasePeriodo, number, number, string, string]> = [
    ["CALENDARIO", 2026, 9, "01/09/2026", "30/09/2026"],
    ["CORTE", 2026, 9, "10/09/2026", "09/10/2026"],
    ["CORTE", 2026, 12, "10/12/2026", "09/01/2027"], // cruce de año
    ["HORAS", 2026, 10, "01/10/2026", "31/10/2026"],
  ];
  for (const [base, anio, mes, d, h] of casos) {
    const f = fechasPeriodo(base, anio, mes);
    const ok = dia(f.desde) === d && dia(f.hasta) === h;
    console.log(`  ${base.padEnd(11)} ${anio}-${mes}: ${dia(f.desde)} -> ${dia(f.hasta)}  ${ok ? "ok" : "MAL"}`);
    comprobar(ok, `${base} ${anio}-${mes} debe ser ${d} -> ${h}`);
  }

  /* --- 2. valor: prorratea sólo en HORAS --- */
  console.log("\n=== valorPeriodo ===");
  // Contrato OPS-2026-002 real del seed: 48.000.000 en 12 meses, 1.920 h
  // contratadas, 25.000 por hora (48.000.000 / 1.920).
  const v = {
    valorTotal: 48_000_000,
    mesesContrato: 12,
    horasContratadas: 1920,
    valorHora: 25_000,
  };
  const cal = valorPeriodo("CALENDARIO", { ...v, horasCertificadas: 120 });
  const hor = valorPeriodo("HORAS", { ...v, horasCertificadas: 120 });
  const sinHoras = valorPeriodo("HORAS", {
    ...v,
    horasContratadas: null,
    valorHora: null,
    horasCertificadas: 120,
  });
  const exceso = valorPeriodo("HORAS", { ...v, horasCertificadas: 200 });

  console.log(`  CALENDARIO, 120 h certificadas -> ${cal.valor.toLocaleString("es-CO")}  (mes completo, no prorratea)`);
  console.log(`  HORAS,      120 h certificadas -> ${hor.valor.toLocaleString("es-CO")}  (120 x 25.000)`);
  console.log(`  HORAS sin valor por hora       -> ${sinHoras.valor.toLocaleString("es-CO")}  + aviso`);
  console.log(`  HORAS,      200 h certificadas -> aviso: ${(exceso.advertencia ?? "(sin aviso)").slice(0, 62)}...`);

  comprobar(cal.valor === 4_000_000, `CALENDARIO debe dar el mes completo (4.000.000), dio ${cal.valor}`);
  comprobar(!cal.proporcional, "CALENDARIO no es proporcional");
  comprobar(hor.valor === 3_000_000, `HORAS 120 x 25.000 debe dar 3.000.000, dio ${hor.valor}`);
  comprobar(hor.proporcional, "HORAS sí es proporcional");
  comprobar(hor.horasMensuales === 160, `horas mensuales 1920/12 = 160, dio ${hor.horasMensuales}`);
  comprobar(sinHoras.advertencia !== null, "HORAS sin valor por hora debe avisar");
  comprobar(exceso.advertencia !== null, "certificar más de 160 h en un mes debe avisar");
  comprobar(
    mesesDeContrato(new Date(Date.UTC(2026, 0, 15)), new Date(Date.UTC(2026, 11, 31))) === 12,
    "ene 15 - dic 31 son 12 meses de calendario",
  );

  /* --- 3. el acta impreso hereda la base --- */
  console.log("\n=== actas sembradas ===");
  const actas = await prisma.acta.findMany({ select: { id: true, numero: true } });
  for (const a of actas) {
    const datos = await cargarDatosActa(a.id);
    if (!datos) {
      console.log(`  ${a.numero}: sin datos`);
      continue;
    }
    const p = datos.periodo;
    console.log(`  ${a.numero}`);
    console.log(`    contrato   : ${datos.contrato.numero}`);
    console.log(`    base       : ${p ? `${p.nombreBase}` : "sin periodo"}`);
    console.log(`    etiqueta   : ${p ? p.etiqueta : "-"}`);
    console.log(`    fechas     : ${p?.desde ? `${dia(p.desde)} -> ${p?.hasta ? dia(p.hasta) : "?"}` : "-"}`);
    console.log(`    proporcional: ${p ? p.proporcional : "-"}   valorEsperado: ${p?.valorEsperado.toLocaleString("es-CO") ?? "-"}`);
    console.log(`    advertencia: ${p?.advertencia ?? "ninguna"}`);
    comprobar(p !== null, `el acta ${a.numero} debe tener periodo`);
  }

  /* --- 4. el acta por horas debe decir que prorratea --- */
  const horasActa = await prisma.acta.findUnique({ where: { numero: "ACTA-2026-003" } });
  if (horasActa) {
    const d = await cargarDatosActa(horasActa.id);
    const p = d?.periodo;
    console.log("\n=== acta por horas (ACTA-2026-003) ===");
    console.log(`  base        : ${p?.nombreBase ?? "-"}`);
    console.log(`  etiqueta    : ${p?.etiqueta ?? "-"}`);
    console.log(`  proporcional: ${p?.proporcional ?? "-"}`);
    console.log(`  valorEsperado: ${p?.valorEsperado.toLocaleString("es-CO") ?? "-"}`);
    console.log(`  valor a pagar: ${d?.valorAPagar.toLocaleString("es-CO") ?? "-"}`);
    console.log(`  observacion  : ${(d?.observaciones[0] ?? "(ninguna)").slice(0, 90)}...`);

    comprobar(p?.base === "HORAS", "el acta 003 debe ser por horas");
    comprobar(p?.proporcional === true, "el acta 003 debe liquidarse proporcional");
    comprobar(p?.horasCertificadas === 120, "debe certificar 120 horas");
    comprobar(p?.valorEsperado === 3_000_000, `valor esperado 3.000.000, dio ${p?.valorEsperado}`);
    comprobar(
      d?.valorAPagar === p?.valorEsperado,
      "lo que pide la cuenta debe coincidir con lo que la clausula de pago dice",
    );
  } else {
    comprobar(false, "falta el acta ACTA-2026-003");
  }

  await prisma.$disconnect();
  console.log(`\n========================================`);
  console.log(fallos === 0 ? "todas las comprobaciones pasan" : `FALLOS: ${fallos}`);
  process.exit(fallos === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
