/**
 * Generación del `.xlsx` del acta de liquidación / certificación.
 *
 * Reproduce el formato de los archivos reales del hospital: encabezado con
 * datos del contrato, tabla de actividades, balance financiero con sus tres
 * columnas, registro presupuestal, valor en letras y bloque de firmas.
 *
 * A diferencia del Excel que se diligencia a mano, el balance sale calculado
 * y con la comprobación `SUMAS IGUALES` hecha, no con fórmulas sueltas que
 * terminan en `#REF!`.
 */

import ExcelJS from "exceljs";
import type { DatosActa } from "./datos";
import { fechaLarga } from "./datos";

const BORDE = {
  top: { style: "thin" as const, color: { argb: "FF94A3B8" } },
  left: { style: "thin" as const, color: { argb: "FF94A3B8" } },
  bottom: { style: "thin" as const, color: { argb: "FF94A3B8" } },
  right: { style: "thin" as const, color: { argb: "FF94A3B8" } },
};

const AZUL = "FF1E293B"; // slate-800, para encabezados de tabla
const GRIS_CLARO = "FFF1F5F9"; // slate-100, para filas clave del balance
const FONT = "Calibri"; // fuente por defecto de Excel, heredada por el resto del libro

const COP = '"$"#,##0';
const moneda = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

/** Escribe una fila clave/valor con la etiqueta en negrita a la izquierda. */
function filaClave(
  ws: ExcelJS.Worksheet,
  fila: number,
  etiqueta: string,
  valor: string | number,
  anchoEtiqueta = 2,
  anchoValor = 6,
) {
  ws.mergeCells(fila, 1, fila, anchoEtiqueta);
  ws.mergeCells(fila, anchoEtiqueta + 1, fila, anchoEtiqueta + anchoValor);

  const celdaEtiqueta = ws.getCell(fila, 1);
  celdaEtiqueta.value = etiqueta;
  celdaEtiqueta.font = { bold: true, size: 10, color: { argb: AZUL } };
  celdaEtiqueta.alignment = { vertical: "middle", horizontal: "left" };
  celdaEtiqueta.border = BORDE;

  const celdaValor = ws.getCell(fila, anchoEtiqueta + 1);
  celdaValor.value = valor;
  celdaValor.alignment = { vertical: "middle", wrapText: true };
  celdaValor.border = BORDE;

  ws.getRow(fila).height = 18;
}

/** Encabezado de sección a todo lo ancho ("BALANCE FINANCIERO"). */
function seccion(ws: ExcelJS.Worksheet, fila: number, titulo: string, hastaCol = 8) {
  ws.mergeCells(fila, 1, fila, hastaCol);
  const c = ws.getCell(fila, 1);
  c.value = titulo;
  c.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
  c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
  c.alignment = { vertical: "middle", horizontal: "left" };
  ws.getRow(fila).height = 20;
}

/** Cabecera de tabla con texto blanco sobre azul, recibiendo pares texto/columna. */
function cabeceraTabla(ws: ExcelJS.Worksheet, fila: number, pares: [string, number][]) {
  pares.forEach(([t, col]) => {
    const c = ws.getCell(fila, col);
    c.value = t;
    c.font = { bold: true, size: 9, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
    c.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    c.border = BORDE;
  });
  ws.getRow(fila).height = 24;
}

export async function construirExcelActa(datos: DatosActa): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "TalentoOPS IA";
  wb.created = new Date();

  const ws = wb.addWorksheet(datos.tipo === "LIQUIDACION" ? "Acta final" : "Certificación", {
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true },
  });

  // 8 columnas: la de actividades necesita ancho, el balance usa las mismas.
  const anchos = [8, 22, 22, 22, 18, 16, 16, 16];
  anchos.forEach((w, i) => (ws.getColumn(i + 1).width = w));

  let f = 1;

  /* --- 1. Encabezado --- */
  ws.mergeCells(f, 1, f, 8);
  const titulo = ws.getCell(f, 1);
  titulo.value =
    datos.tipo === "LIQUIDACION"
      ? "ACTA DE TERMINACIÓN FINAL"
      : `CERTIFICACIÓN DE CUMPLIMIENTO PARCIAL No. ${datos.numero.split("-").pop()}`;
  titulo.font = { bold: true, size: 14, color: { argb: AZUL } };
  titulo.alignment = { horizontal: "center", vertical: "middle" };
  ws.getRow(f).height = 26;
  f += 2;

  filaClave(ws, f++, "CIUDAD Y FECHA", `${datos.ciudad}, ${fechaLarga(datos.fechaEmision)}`);
  filaClave(ws, f++, "CONTRATO No.", `${datos.contrato.numero} DEL ${fechaLarga(datos.contrato.fechaInicio).toUpperCase()}`);
  filaClave(ws, f++, "OBJETO", datos.contrato.objeto);
  filaClave(ws, f++, "CONTRATANTE", `${datos.contrato.contratante}${datos.contrato.nitContratante ? ` — NIT ${datos.contrato.nitContratante}` : ""}`);
  filaClave(ws, f++, "CONTRATISTA", `${datos.contrato.contratista} — C.C. ${datos.contrato.documento}`);
  filaClave(ws, f++, "SUPERVISOR", datos.contrato.supervisor);
  filaClave(ws, f++, "No. CDP", datos.contrato.valorInicial !== null ? (datos.presupuesto.cdp ?? "N/A") : "N/A");
  filaClave(ws, f++, "No. RP", datos.presupuesto.rp ?? "N/A");
  filaClave(ws, f++, "RUBRO PRESUPUESTAL", datos.presupuesto.rubro ?? "N/A");
  filaClave(ws, f++, "FECHA ACTA DE INICIO", fechaLarga(datos.contrato.fechaInicio).toUpperCase());
  filaClave(ws, f++, "FECHA DE TERMINACIÓN", fechaLarga(datos.contrato.fechaFin).toUpperCase());
  filaClave(ws, f++, "VALOR INICIAL DEL CONTRATO", datos.contrato.valorInicial);
  filaClave(ws, f++, "VALOR DE ANTICIPO", datos.contrato.anticipo ?? "N/A");
  filaClave(ws, f++, "VALOR ADICIONAL", datos.contrato.valorAdiciones || "N/A");
  filaClave(ws, f++, "TOTAL VALOR", datos.contrato.valorTotal);
  filaClave(ws, f++, "PLAZO INICIAL", `${datos.contrato.plazoInicialDias} días`);
  if (datos.contrato.diasSuspendidos > 0) {
    filaClave(ws, f++, "SUSPENSIÓN (TIEMPO)", `${datos.contrato.diasSuspendidos} días`);
    filaClave(ws, f++, "TOTAL EN PLAZO", `${datos.contrato.plazoInicialDias + datos.contrato.diasSuspendidos} días`);
  }
  if (datos.periodo) {
    // El nombre de la base va en el acta: un certificado por horas que sólo
    // imprime fechas de mes se lee como si fuera calendario, y esa lectura
    // termina en discusión de pago.
    filaClave(ws, f++, "BASE DEL PERIODO", datos.periodo.nombreBase.toUpperCase());
    filaClave(ws, f++, "PERIODO CERTIFICADO", datos.periodo.etiqueta);
    if (datos.periodo.proporcional) {
      filaClave(ws, f++, "FORMA DE LIQUIDACIÓN", "PRORRATEO PROPORCIONAL A HORAS CUMPLIDAS");
    }
  }
  f += 1;

  /* --- 2. Tabla de actividades --- */
  seccion(ws, f++, "1. ACTIVIDADES U OBLIGACIONES EJECUTADAS");
  ws.mergeCells(f, 2, f, 4); // descripción ocupa 3 columnas
  ws.mergeCells(f, 5, f, 7); // evidencias ocupa 3 columnas
  cabeceraTabla(ws, f++, [
    ["OBLIG.", 1],
    ["DESCRIPCIÓN DETALLADA DE LAS ACTIVIDADES REALIZADAS", 2],
    ["EVIDENCIAS O SOPORTES", 5],
    ["AVANCE", 8],
  ]);

  datos.actividades.forEach((a) => {
    ws.mergeCells(f, 2, f, 4);
    ws.mergeCells(f, 5, f, 7);

    const oblig = ws.getCell(f, 1);
    oblig.value = a.orden;
    oblig.alignment = { vertical: "top", horizontal: "center" };
    oblig.border = BORDE;

    const desc = ws.getCell(f, 2);
    desc.value = a.descripcion;
    desc.alignment = { vertical: "top", wrapText: true };
    desc.border = BORDE;

    const evi = ws.getCell(f, 5);
    evi.value = a.evidencia;
    evi.alignment = { vertical: "top", wrapText: true };
    evi.border = BORDE;

    const av = ws.getCell(f, 8);
    av.value = a.avance > 0 ? 1 : 0;
    av.numFmt = "0%";
    av.alignment = { vertical: "top", horizontal: "center" };
    av.border = BORDE;

    // altura estimada según el texto más largo de la fila
    const lineas = Math.ceil(Math.max(a.descripcion.length / 55, a.evidencia.length / 45, 1));
    ws.getRow(f).height = Math.min(120, 15 * lineas);
    f += 1;
  });
  f += 1;

  /* --- 3. Observaciones de la supervisión --- */
  if (datos.observaciones.length) {
    seccion(ws, f++, "2. OBSERVACIONES DE LA SUPERVISIÓN");
    for (const o of datos.observaciones) {
      ws.mergeCells(f, 1, f, 8);
      const c = ws.getCell(f, 1);
      c.value = o;
      c.alignment = { vertical: "top", wrapText: true };
      c.border = BORDE;
      ws.getRow(f).height = Math.min(90, 15 * Math.ceil(o.length / 150));
      f += 1;
    }
    f += 1;
  }

  /* --- 3. Planillas de seguridad social --- */
  // La ausencia de planillas también es información que debe imprimirse: un
  // acta sin sustento de seguridad social no puede parecer igual que una con.
  let numSeccion = 2;
  if (datos.planillas.length) {
    seccion(ws, f++, `${++numSeccion}. APORTES AL SISTEMA DE SEGURIDAD SOCIAL`);
    ws.mergeCells(f, 4, f, 6);
    cabeceraTabla(ws, f++, [
      ["PLANILLA No.", 1],
      ["PERIODO SALUD", 2],
      ["PERIODO PENSIÓN, ARL", 3],
      ["VALOR", 7],
    ]);

    datos.planillas.forEach((p) => {
      ws.mergeCells(f, 4, f, 6);
      ws.getCell(f, 1).value = p.planillaNumero;
      ws.getCell(f, 2).value = p.periodoSalud ?? "N/A";
      ws.getCell(f, 3).value = p.periodoPensionArl ?? "N/A";
      const v = ws.getCell(f, 7);
      v.value = p.valor;
      v.numFmt = COP;

      for (const col of [1, 2, 3, 7]) {
        ws.getCell(f, col).border = BORDE;
        ws.getCell(f, col).alignment = { vertical: "middle", horizontal: col === 7 ? "right" : "center" };
      }
      ws.getRow(f).height = 18;
      f += 1;
    });
    f += 1;
  }

  /* --- Control del 40 % de seguridad social --- */
  // Se imprime siempre, y se imprime con sus tres montos: acreditado, sin
  // verificar y rechazado. Un sólo total oculta la diferencia entre "no pagó"
  // y "pagó y nadie revisó", que son dos acciones distintas.
  seccion(ws, f++, `${++numSeccion}. CONTROL DEL 40 % DE SEGURIDAD SOCIAL (ART. 244 LEY 1955 DE 2019)`);
  for (const [titulo, ev] of [
    ["DEL PERIODO QUE CERTIFICA ESTE ACTA", datos.seguridadSocial],
    ["AL CIERRE DEL CONTRATO", datos.seguridadSocialCierre],
  ] as const) {
    if (!ev) continue;

    ws.mergeCells(f, 1, f, 8);
    const t = ws.getCell(f, 1);
    t.value = titulo;
    t.font = { name: FONT, size: 10, bold: true, color: { argb: "FF334155" } };
    t.alignment = { vertical: "middle" };
    ws.getRow(f).height = 18;
    f += 1;

    for (const [etiqueta, valor, color] of [
      ["EXIGIDO (40 %)", ev.exigido, "FF1E293B"],
      ["ACREDITADO (VERIFICADO)", ev.aportado, ev.cumple ? "FF047857" : "FFB91C1C"],
      ["SIN VERIFICAR — NO CUENTA", ev.sinVerificar, "FFB45309"],
      ["RECHAZADO — NO CUENTA", ev.rechazado, "FFB91C1C"],
      [ev.cumple ? "EXCEDENTE" : "FALTANTE", Math.abs(ev.diferencia), ev.cumple ? "FF047857" : "FFB91C1C"],
    ] as const) {
      if (etiqueta.includes("SIN VERIFICAR") && ev.sinVerificar === 0) continue;
      if (etiqueta.includes("RECHAZADO") && ev.rechazado === 0) continue;

      ws.mergeCells(f, 1, f, 4);
      ws.mergeCells(f, 5, f, 8);
      const e = ws.getCell(f, 1);
      e.value = etiqueta;
      e.font = { name: FONT, size: 10, color: { argb: "FF475569" } };
      e.alignment = { vertical: "middle" };

      const v = ws.getCell(f, 5);
      v.value = valor;
      v.numFmt = COP;
      v.font = { name: FONT, size: 10, bold: true, color: { argb: color } };
      v.alignment = { vertical: "middle", horizontal: "right" };

      for (const col of [1, 4, 5, 8]) ws.getCell(f, col).border = BORDE;
      ws.getRow(f).height = 16;
      f += 1;
    }

    ws.mergeCells(f, 1, f, 8);
    const r = ws.getCell(f, 1);
    r.value = `RESULTADO: ${ev.cumple ? "CUMPLE" : "NO CUMPLE"}${
      ev.observacion ? ` — ${ev.observacion}` : ""
    }`;
    r.font = {
      name: FONT,
      size: 9,
      italic: true,
      color: { argb: ev.cumple ? "FF047857" : "FFB91C1C" },
    };
    r.alignment = { vertical: "middle", wrapText: true };
    ws.getRow(f).height = 28;
    f += 2;
  }

  /* --- Balance financiero --- */
  seccion(ws, f++, `${++numSeccion}. BALANCE FINANCIERO`);
  ws.mergeCells(f, 3, f, 4);
  ws.mergeCells(f, 5, f, 6);
  ws.mergeCells(f, 7, f, 8);
  cabeceraTabla(ws, f++, [
    ["", 1],
    ["DETALLE", 2],
    ["VALOR", 3],
    ["VALOR EJECUTADO", 5],
    ["VALOR PAGADO", 7],
  ]);

  const resaltadas = new Set(["VALOR DEL CONTRATO", "SALDO POR EJECUTAR"]);

  datos.balance.filas.forEach((fila) => {
    ws.mergeCells(f, 3, f, 4);
    ws.mergeCells(f, 5, f, 6);
    ws.mergeCells(f, 7, f, 8);

    const esResaltada = resaltadas.has(fila.detalle);
    const celda = ws.getCell(f, 2);
    celda.value = fila.detalle;
    celda.font = { bold: esResaltada, size: 10 };
    celda.alignment = { vertical: "middle", wrapText: true };
    celda.border = BORDE;

    if (esResaltada) {
      celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRIS_CLARO } };
    }

    const poner = (col: number, valor: number | null) => {
      const c = ws.getCell(f, col);
      c.border = BORDE;
      c.alignment = { vertical: "middle", horizontal: "right" };
      if (esResaltada) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRIS_CLARO } };
      if (valor !== null) {
        c.value = valor;
        c.numFmt = COP;
        c.font = { bold: esResaltada, size: 10 };
      }
    };

    poner(3, fila.valor);
    poner(5, fila.ejecutado);
    poner(7, fila.pagado);
    ws.getRow(f).height = 18;
    f += 1;
  });

  // Fila de comprobación: la suma debe dar el valor del contrato.
  ws.mergeCells(f, 2, f, 4);
  ws.mergeCells(f, 5, f, 8);
  const cuadre = ws.getCell(f, 2);
  cuadre.value = datos.balance.cuadra ? "SUMAS IGUALES" : "⚠ NO CUADRA";
  cuadre.font = { bold: true, size: 10, color: { argb: datos.balance.cuadra ? "FF15803D" : "FFB91C1C" } };
  cuadre.fill = { type: "pattern", pattern: "solid", fgColor: { argb: datos.balance.cuadra ? "FFF0FDF4" : "FFFEE2E2" } };
  cuadre.border = BORDE;
  cuadre.alignment = { vertical: "middle" };

  const totalCelda = ws.getCell(f, 5);
  totalCelda.value = datos.balance.valorContrato;
  totalCelda.numFmt = COP;
  totalCelda.font = { bold: true, size: 10 };
  totalCelda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: datos.balance.cuadra ? "FFF0FDF4" : "FFFEE2E2" } };
  totalCelda.border = BORDE;
  totalCelda.alignment = { vertical: "middle", horizontal: "right" };
  ws.getRow(f).height = 18;
  f += 2;

  /* --- 6. Disposición de pago --- */
  seccion(ws, f++, `${++numSeccion}. DISPOSICIÓN DE PAGO`);
  filaClave(ws, f++, "REGISTRO PRESUPUESTAL", datos.presupuesto.rp ?? "N/A");
  filaClave(ws, f++, "RUBRO", datos.presupuesto.rubro ?? "N/A");
  filaClave(ws, f++, "VALOR A PAGAR PRESENTE ACTA", datos.valorAPagar);
  ws.getCell(f - 1, 3).numFmt = COP;
  filaClave(ws, f++, "VALOR A PAGAR", datos.valorLetras);
  filaClave(
    ws,
    f++,
    "PORCENTAJE DE EJECUCIÓN",
    `${Math.round(datos.porcentajeEjecucion)}%${datos.balance.saldoPorEjecutar === 0 ? " — SE EJECUTÓ EL 100% DEL CONTRATO" : ""}`,
  );
  f += 1;

  /* --- 7. Base legal --- */
  ws.mergeCells(f, 1, f, 8);
  const legal = ws.getCell(f, 1);
  legal.value = datos.baseLegal;
  legal.alignment = { vertical: "top", wrapText: true };
  legal.font = { size: 8, italic: true, color: { argb: "FF475569" } };
  ws.getRow(f).height = Math.min(80, 12 * Math.ceil(datos.baseLegal.length / 160));
  f += 2;

  /* --- 8. Firmas --- */
  ws.mergeCells(f, 1, f, 8);
  const certifica = ws.getCell(f, 1);
  certifica.value =
    "CON EL PRESENTE DOCUMENTO LA SUPERVISIÓN CERTIFICA CON SU FIRMA EL CUMPLIMIENTO DEL OBJETO CONTRACTUAL DURANTE EL PERIODO INFORMADO.";
  certifica.font = { bold: true, size: 9 };
  certifica.alignment = { vertical: "middle", wrapText: true };
  certifica.border = BORDE;
  ws.getRow(f).height = 28;
  f += 2;

  for (const firma of datos.firmas) {
    const col = (firma.orden - 1) * 2 + 1;

    const linea = ws.getCell(f, col);
    linea.value = firma.firmado ? "✔ firmado" : "________________________";
    linea.font = { size: 9, color: { argb: firma.firmado ? "FF15803D" : "FF94A3B8" } };
    linea.alignment = { horizontal: "center" };

    ws.mergeCells(f, col, f, col + 1);
    ws.mergeCells(f + 1, col, f + 1, col + 1);
    ws.mergeCells(f + 2, col, f + 2, col + 1);

    const nombre = ws.getCell(f + 1, col);
    nombre.value = firma.nombre;
    nombre.font = { bold: true, size: 9 };
    nombre.alignment = { horizontal: "center" };

    const cargo = ws.getCell(f + 2, col);
    cargo.value = firma.cargo;
    cargo.font = { size: 8, color: { argb: "FF475569" } };
    cargo.alignment = { horizontal: "center" };
  }
  ws.getRow(f).height = 20;
  ws.getRow(f + 1).height = 16;
  ws.getRow(f + 2).height = 14;

  // Las columnas 9+ no existen; si hay más de 4 firmas se comprimen en 2 columnas.
  if (datos.firmas.length > 4) {
    ws.getColumn(8).width = 16;
  }

  return wb.xlsx.writeBuffer() as unknown as Promise<Uint8Array>;
}

export { moneda };
