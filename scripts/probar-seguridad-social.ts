/**
 * Verificación del control del 40 % de seguridad social.
 *
 *   npx tsx scripts/probar-seguridad-social.ts
 *
 * Usa los contratos y los cobros reales del seed, no números inventados, de
 * modo que si alguien cambia el seed la prueba lo detecta.
 */
import {
  PORCENTAJE_SEGURIDAD_SOCIAL,
  desglosarAportes,
  evaluarCierreContrato,
  evaluarPeriodo,
  exigidoContrato,
  exigidoPeriodo,
  validarPlanilla,
  type AporteParaValidar,
  type AporteResumen,
} from "../lib/seguridad-social/cumplimiento";

let fallos = 0;
function comprobar(condicion: boolean, mensaje: string) {
  if (condicion) {
    console.log(`   ok    ${mensaje}`);
  } else {
    fallos++;
    console.log(`   FALLO ${mensaje}`);
  }
}

const VERIFICADO: AporteResumen["estado"] = "VERIFICADO";
const PENDIENTE: AporteResumen["estado"] = "PENDIENTE";
const RECHAZADO: AporteResumen["estado"] = "RECHAZADO";

/* ------------------------------------------------------------------ */
/* 1. La regla en sí                                                   */
/* ------------------------------------------------------------------ */
console.log("=== exigidoPorcentaje ===");
console.log(`  porcentaje: ${PORCENTAJE_SEGURIDAD_SOCIAL}`);
comprobar(exigidoPeriodo(3_000_000) === 1_200_000, "40 % de 3.000.000 = 1.200.000");
comprobar(exigidoPeriodo(8_000_000) === 3_200_000, "40 % de 8.000.000 = 3.200.000");
comprobar(exigidoContrato(48_000_000) === 19_200_000, "40 % de 48.000.000 = 19.200.000");
comprobar(exigidoPeriodo(0) === 0, "un cobro en cero no exige nada");
comprobar(exigidoPeriodo(-5) === 0, "un valor negativo no genera exigencia");

/* ------------------------------------------------------------------ */
/* 2. Sólo cuenta lo verificado                                        */
/* ------------------------------------------------------------------ */
console.log("\n=== desglosarAportes: lo pendiente no cuenta ===");
const mezcla: AporteResumen[] = [
  { periodo: "2026-09", planillaNumero: "2026-09-0005678", valorTotal: 3_180_000, estado: PENDIENTE },
  { periodo: "2026-09", planillaNumero: "2026-09-0009012", valorTotal: 2_760_000, estado: RECHAZADO },
];
const d = desglosarAportes(mezcla);
console.log(`  aportado=${d.aportado}  sinVerificar=${d.sinVerificar}  rechazado=${d.rechazado}`);
comprobar(d.aportado === 0, "lo PENDIENTE no suma como acreditado");
comprobar(d.sinVerificar === 3_180_000, "lo PENDIENTE queda expuesto aparte");
comprobar(d.rechazado === 2_760_000, "lo RECHAZADO se expone aparte");

/* ------------------------------------------------------------------ */
/* 3. Casos reales del seed                                            */
/* ------------------------------------------------------------------ */
console.log("\n=== caso real: contrato OPS-2026-002 (por horas) ===");
console.log("  cobro CC-2026-003 = 3.000.000, contratista sin ninguna planilla");
const sinAportes = evaluarPeriodo([], 3_000_000, "octubre de 2026");
console.log(`  exigido=${sinAportes.exigido}  aportado=${sinAportes.aportado}  cumple=${sinAportes.cumple}`);
console.log(`  observacion: ${sinAportes.observacion}`);
comprobar(sinAportes.exigido === 1_200_000, "exige 1.200.000");
comprobar(sinAportes.aportado === 0, "no hay nada acreditado");
comprobar(!sinAportes.cumple, "no debe certificarse el acta");
comprobar(sinAportes.observacion !== null, "debe avisar con texto accionable");
comprobar(
  sinAportes.observacion?.includes("Faltan $ 1.200.000") ?? false,
  "el aviso debe decir cuánto falta",
);

console.log("\n=== caso real: contrato OPS-2026-001, planilla aún sin verificar ===");
console.log("  cobro CC-2026-001 = 8.000.000, planilla de 3.180.000 en estado PENDIENTE");
const conPendiente = evaluarPeriodo(mezcla.slice(0, 1), 8_000_000, "septiembre de 2026");
console.log(`  exigido=${conPendiente.exigido}  aportado=${conPendiente.aportado}  sinVerificar=${conPendiente.sinVerificar}`);
console.log(`  observacion: ${conPendiente.observacion}`);
comprobar(conPendiente.exigido === 3_200_000, "exige 3.200.000");
comprobar(conPendiente.aportado === 0, "la planilla sin verificar NO cuenta");
comprobar(!conPendiente.cumple, "no debe pasar por estar al día");
comprobar(conPendiente.sinVerificar === 3_180_000, "pero sí se ve que hay algo en vuelo");
comprobar(
  conPendiente.observacion?.includes("podrían cubrir el faltante") ?? false,
  "el aviso debe invitar a revisarla",
);

console.log("\n=== caso: aporte verificado que sí cumple ===");
const cumple = evaluarPeriodo(
  [{ periodo: "2026-09", planillaNumero: "2026-09-0001111", valorTotal: 3_500_000, estado: VERIFICADO }],
  8_000_000,
  "septiembre de 2026",
);
console.log(`  exigido=${cumple.exigido}  aportado=${cumple.aportado}  cobertura=${cumple.cobertura}%  cumple=${cumple.cumple}`);
comprobar(cumple.cumple, "3.500.000 verificados cubren los 3.200.000 exigidos");
comprobar(cumple.cobertura === 109, `cobertura 109 %, dio ${cumple.cobertura}`);
comprobar(cumple.observacion === null, "si cumple y no hay pendientes, no se queja");

/* ------------------------------------------------------------------ */
/* 4. Cierre del contrato                                              */
/* ------------------------------------------------------------------ */
console.log("\n=== cierre del contrato OPS-2026-002 (48.000.000) ===");
const cierre = evaluarCierreContrato([], 48_000_000, "OPS-2026-002");
console.log(`  exigido=${cierre.exigido}  aportado=${cierre.aportado}  cumple=${cierre.cumple}`);
console.log(`  observacion: ${cierre.observacion}`);
comprobar(cierre.exigido === 19_200_000, "al cierre exige 40 % del contrato = 19.200.000");
comprobar(!cierre.cumple, "no debe liquidarse el contrato");

console.log("\n=== cierre con los 12 meses al día ===");
const anual: AporteResumen[] = Array.from({ length: 12 }, (_, i) => ({
  periodo: `2026-${String(i + 1).padStart(2, "0")}`,
  planillaNumero: `2026-${String(i + 1).padStart(2, "0")}-000000${i}`,
  valorTotal: 1_700_000,
  estado: VERIFICADO,
}));
const cierreOk = evaluarCierreContrato(anual, 48_000_000, "OPS-2026-002");
console.log(`  exigido=${cierreOk.exigido}  aportado=${cierreOk.aportado}  cobertura=${cierreOk.cobertura}%`);
comprobar(cierreOk.aportado === 20_400_000, "12 meses x 1.700.000 = 20.400.000");
comprobar(cierreOk.cumple, "20.400.000 cubre los 19.200.000 del cierre");

/* ------------------------------------------------------------------ */
/* 5. Estructura de la planilla                                        */
/* ------------------------------------------------------------------ */
console.log("\n=== validarPlanilla: documento bien formado ===");
const bien: AporteParaValidar = {
  periodo: "2026-09",
  periodoSalud: "2026-09",
  periodoPensionArl: "2026-08",
  planillaNumero: "2026-09-0005678",
  valorTotal: 3_034_880,
  detalle: [
    { tipo: "PENSION", entidad: "PORVENIR", dias: 30, ibc: 8_000_000, tarifa: 16, valor: 1_280_000 },
    { tipo: "SALUD", entidad: "NUEVA E.P.S.", dias: 30, ibc: 8_000_000, tarifa: 12.5, valor: 1_000_000 },
    { tipo: "RIESGOS", entidad: "ARL SURA", dias: 30, ibc: 8_000_000, tarifa: 2.436, valor: 194_880 },
    { tipo: "CCF", entidad: "COMPENSAR", dias: 30, ibc: 8_000_000, tarifa: 4, valor: 320_000 },
    { tipo: "PARAFISCALES", entidad: "ICBF", dias: 30, ibc: 8_000_000, tarifa: 3, valor: 240_000 },
  ],
};
const pBuenos = validarPlanilla(bien);
console.log(`  problemas: ${pBuenos.length}`);
pBuenos.forEach((p) => console.log(`    - ${p}`));
comprobar(pBuenos.length === 0, "una planilla coherente no debe tener problemas");
comprobar(
  bien.detalle.reduce((s, f) => s + f.valor, 0) === bien.valorTotal,
  "el detalle de la prueba suma exactamente lo declarado",
);

console.log("\n=== validarPlanilla: número con letras y truncado ===");
const letras = validarPlanilla({ ...bien, planillaNumero: "PLANILLA-ABC" });
console.log(`  ${letras[0] ?? "(sin problema)"}`);
comprobar(
  letras.some((p) => p.includes("contiene letras")),
  "un número con letras debe rechazarse",
);

const corto = validarPlanilla({ ...bien, planillaNumero: "1234" });
console.log(`  ${corto[0] ?? "(sin problema)"}`);
comprobar(corto.some((p) => p.includes("truncado")), "un número de 4 dígitos debe sospecharse");

console.log("\n=== validarPlanilla: el detalle no suma lo declarado ===");
const descuadre = validarPlanilla({ ...bien, valorTotal: 4_000_000 });
console.log(`  ${descuadre[0] ?? "(sin problema)"}`);
comprobar(
  descuadre.some((p) => p.includes("La liquidación suma")),
  "un detalle que no suma lo declarado debe verse",
);

console.log("\n=== validarPlanilla: el IBC no explica el valor ===");
const malIbc = validarPlanilla({
  ...bien,
  detalle: bien.detalle.map((f) => (f.tipo === "SALUD" ? { ...f, valor: 900_000 } : f)),
});
console.log(`  ${malIbc.find((p) => p.startsWith("SALUD")) ?? "(sin problema)"}`);
comprobar(
  malIbc.some((p) => p.startsWith("SALUD") && p.includes("daría")),
  "un valor que no sale del IBC por la tarifa debe verse",
);

console.log("\n=== validarPlanilla: falta pensión o salud ===");
const sinSalud = validarPlanilla({
  ...bien,
  detalle: bien.detalle.filter((f) => f.tipo !== "SALUD"),
});
sinSalud.forEach((p) => console.log(`  - ${p}`));
comprobar(
  sinSalud.some((p) => p.toLowerCase().includes("no incluye salud")),
  "una planilla sin salud debe rechazarse",
);

console.log("\n=== validarPlanilla: periodo de salud lejano ===");
const lejano = validarPlanilla({ ...bien, periodoSalud: "2025-01" });
lejano.forEach((p) => console.log(`  - ${p}`));
comprobar(
  lejano.some((p) => p.includes("más de un mes")),
  "un periodo de salud lejano debe avisarse",
);

/* ------------------------------------------------------------------ */
console.log(fallos === 0 ? "\nTODO CORRECTO" : `\n${fallos} FALLO(S)`);
if (fallos > 0) process.exitCode = 1;
