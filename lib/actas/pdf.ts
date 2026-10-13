/**
 * Generación del PDF del acta de liquidación / certificación.
 *
 * Usa la misma `DatosActa` que el `.xlsx` y que la vista en pantalla, así que
 * los tres salen idénticos: si se corrige un cálculo, se corrige en los tres.
 *
 * Se usa `pdf-lib` (JavaScript puro, sin binarios ni descargas) en vez de un
 * motor de render, porque en la red local del hospital no se puede depender de
 * descargar fuentes ni binarios en tiempo de ejecución. La tipografía es la
 * Helvetica estándar del formato PDF, que ya trae los acentos en español.
 */

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { DatosActa } from "./datos";
import { fechaLarga } from "./datos";

/* Paleta alineada al design system EGAN (neutros slate + azul primario). */
const AZUL = rgb(0.118, 0.161, 0.231); // slate-800
const GRIS = rgb(0.392, 0.455, 0.545); // slate-500
const GRIS_CLARO = rgb(0.945, 0.961, 0.976); // slate-100
const BORDE = rgb(0.824, 0.855, 0.898); // slate-300
const NEGRO = rgb(0.059, 0.09, 0.165); // slate-900
const BLANCO = rgb(1, 1, 1);

const ANCHO_PAGINA = 842; // A4 apaisado
const ALTO_PAGINA = 595;
const MARGEN_X = 34;
const MARGEN_SUP = 34;
const MARGEN_INF = 34;
const ANCHO_UTIL = ANCHO_PAGINA - MARGEN_X * 2;

const moneda = (v: number | null) =>
  v === null
    ? ""
    : new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "COP",
        maximumFractionDigits: 0,
      }).format(v);

/**
 * Helvetica usa codificación WinAnsi, que no tiene emoji ni símbolos
 * modernos. Si se deja uno, `pdf-lib` lanza al serializar, así que se
 * normalizan a texto ASCII antes de medir o dibujar.
 */
const seguro = (t: string) =>
  t
    .replace(/⚠/g, "ADVERTENCIA:")
    .replace(/✔/g, "[x]")
    .replace(/[–—]/g, "-")
    .replace(/ /g, " ");

type Fuentes = { normal: PDFFont; negrita: PDFFont; cursiva: PDFFont };

/* ------------------------------------------------------------------ */
/* Motor de maquetación mínimo                                         */
/* ------------------------------------------------------------------ */

class Maquetador {
  private y = ALTO_PAGINA - MARGEN_SUP;

  constructor(
    private doc: PDFDocument,
    private fuentes: Fuentes,
    private page: PDFPage,
  ) {}

  get pagina() {
    return this.page;
  }

  /** Salto de línea vertical, creando página si se pasa del pie. */
  bajar(px: number) {
    this.y -= px;
    if (this.y < MARGEN_INF) this.nuevaPagina();
  }

  nuevaPagina() {
    this.page = this.doc.addPage([ANCHO_PAGINA, ALTO_PAGINA]);
    this.y = ALTO_PAGINA - MARGEN_SUP;
  }

  /** ¿Cabe este bloque en la página actual? */
  cabe(px: number) {
    return this.y - px > MARGEN_INF;
  }

  /** Parte un texto en líneas que quepan en `ancho`. */
  envolver(texto: string, fuente: PDFFont, size: number, ancho: number): string[] {
    const limpio = seguro(texto);
    const lineas: string[] = [];

    for (const parrafo of limpio.split("\n")) {
      const palabras = parrafo.split(/\s+/).filter(Boolean);
      if (!palabras.length) {
        lineas.push("");
        continue;
      }

      let actual = "";
      for (const p of palabras) {
        const prueba = actual ? `${actual} ${p}` : p;
        if (fuente.widthOfTextAtSize(prueba, size) <= ancho) {
          actual = prueba;
        } else {
          if (actual) lineas.push(actual);
          actual = p;
        }
      }
      if (actual) lineas.push(actual);
    }

    return lineas;
  }

  /** Encabezado institucional de la primera página. */
  cabecera(titulo: string) {
    const t = "E.S.E. HOSPITAL LOCAL DE TAURAMENA - CASANARE";
    this.page.drawText(t, {
      x: (ANCHO_PAGINA - this.fuentes.normal.widthOfTextAtSize(t, 8)) / 2,
      y: this.y,
      size: 8,
      font: this.fuentes.normal,
      color: GRIS,
    });
    this.bajar(10);
    this.page.drawLine({
      start: { x: MARGEN_X, y: this.y },
      end: { x: ANCHO_PAGINA - MARGEN_X, y: this.y },
      thickness: 0.7,
      color: BORDE,
    });
    this.bajar(18);

    const w = this.fuentes.negrita.widthOfTextAtSize(titulo, 14);
    this.page.drawText(titulo, {
      x: (ANCHO_PAGINA - w) / 2,
      y: this.y,
      size: 14,
      font: this.fuentes.negrita,
      color: AZUL,
    });
    this.bajar(16);
  }

  /** Banda de sección: texto blanco sobre azul. */
  seccion(titulo: string) {
    if (!this.cabe(26)) this.nuevaPagina();
    this.bajar(12);

    const alto = 14;
    this.page.drawRectangle({
      x: MARGEN_X,
      y: this.y - 3,
      width: ANCHO_UTIL,
      height: alto,
      color: AZUL,
    });
    this.page.drawText(seguro(titulo), {
      x: MARGEN_X + 5,
      y: this.y,
      size: 9,
      font: this.fuentes.negrita,
      color: BLANCO,
    });
    this.bajar(alto + 4);
  }

  /** Fila clave/valor con la etiqueta en negrita. */
  filaClave(etiqueta: string, valor: string, anchoEtiqueta = 118) {
    const size = 7.5;
    const altoTexto = 9;
    const lineasValor = this.envolver(valor, this.fuentes.normal, size, ANCHO_UTIL - anchoEtiqueta - 10);
    const alto = Math.max(altoTexto + 4, lineasValor.length * altoTexto + 4);

    if (!this.cabe(alto)) this.nuevaPagina();

    const yTop = this.y;
    this.page.drawLine({
      start: { x: MARGEN_X, y: yTop - alto },
      end: { x: MARGEN_X + ANCHO_UTIL, y: yTop - alto },
      thickness: 0.4,
      color: BORDE,
    });

    this.page.drawText(seguro(etiqueta), {
      x: MARGEN_X + 2,
      y: yTop - altoTexto,
      size,
      font: this.fuentes.negrita,
      color: AZUL,
    });

    lineasValor.forEach((l, i) => {
      this.page.drawText(l, {
        x: MARGEN_X + anchoEtiqueta,
        y: yTop - altoTexto - i * altoTexto,
        size,
        font: this.fuentes.normal,
        color: NEGRO,
      });
    });

    this.y = yTop - alto;
  }

  /**
   * Tabla con anchos por columna. Las celdas se envuelven y la fila crece
   * según la más alta; si no cabe entera se pasa a página nueva en vez de
   * cortarla a la mitad.
   */
  tabla(cols: { encabezado: string; ancho: number; alinear?: "izq" | "der" | "centro" }[], filas: string[][]) {
    const size = 7;
    const altoLinea = 8.5;
    const pad = 3;

    /* cabecera */
    const lineasCab = cols.map((c) => this.envolver(c.encabezado, this.fuentes.negrita, size, c.ancho - pad * 2));
    const altoCab = Math.max(...lineasCab.map((l) => l.length)) * altoLinea + pad * 2;

    if (!this.cabe(altoCab + 20)) this.nuevaPagina();
    this.dibujarCeldaFondo(MARGEN_X, this.y - altoCab, cols.reduce((s, c) => s + c.ancho, 0), altoCab, AZUL);

    let x = MARGEN_X;
    cols.forEach((c, i) => {
      lineasCab[i].forEach((l, j) => {
        const w = this.fuentes.negrita.widthOfTextAtSize(l, size);
        const cx =
          c.alinear === "der"
            ? x + c.ancho - pad - w
            : c.alinear === "centro"
              ? x + (c.ancho - w) / 2
              : x + pad;
        this.page.drawText(l, {
          x: cx,
          y: this.y - pad - size - j * altoLinea,
          size,
          font: this.fuentes.negrita,
          color: BLANCO,
        });
      });
      x += c.ancho;
    });
    this.y -= altoCab;

    /* filas */
    filas.forEach((fila) => {
      const envueltas = fila.map((celda, i) =>
        this.envolver(celda, this.fuentes.normal, size, cols[i].ancho - pad * 2),
      );
      const alto = Math.max(...envueltas.map((l) => l.length)) * altoLinea + pad * 2;

      if (!this.cabe(alto)) {
        this.nuevaPagina();
        // repite la cabecera en la página nueva para que la tabla siga siendo legible
        this.tabla(cols, []);
      }

      const yTop = this.y;
      let cx = MARGEN_X;
      envueltas.forEach((lineas, i) => {
        const c = cols[i];
        lineas.forEach((l, j) => {
          const w = this.fuentes.normal.widthOfTextAtSize(l, size);
          const px =
            c.alinear === "der"
              ? cx + c.ancho - pad - w
              : c.alinear === "centro"
                ? cx + (c.ancho - w) / 2
                : cx + pad;
          this.page.drawText(l, {
            x: px,
            y: yTop - pad - size - j * altoLinea,
            size,
            font: this.fuentes.normal,
            color: NEGRO,
          });
        });
        cx += c.ancho;
      });

      this.page.drawLine({
        start: { x: MARGEN_X, y: yTop - alto },
        end: { x: MARGEN_X + cols.reduce((s, c) => s + c.ancho, 0), y: yTop - alto },
        thickness: 0.4,
        color: BORDE,
      });
      this.y = yTop - alto;
    });
  }

  /** Fondo rectangular a todo ancho (para filas resaltadas del balance). */
  banda(texto: string, resaltada: boolean) {
    const size = 7.5;
    const alto = 12;
    if (!this.cabe(alto)) this.nuevaPagina();

    if (resaltada) {
      this.dibujarCeldaFondo(MARGEN_X, this.y - alto, ANCHO_UTIL, alto, GRIS_CLARO);
    }
    this.page.drawText(seguro(texto), {
      x: MARGEN_X + 2,
      y: this.y - alto + 4,
      size,
      font: resaltada ? this.fuentes.negrita : this.fuentes.normal,
      color: resaltada ? AZUL : NEGRO,
    });
    this.page.drawLine({
      start: { x: MARGEN_X, y: this.y - alto },
      end: { x: MARGEN_X + ANCHO_UTIL, y: this.y - alto },
      thickness: 0.4,
      color: BORDE,
    });
    this.y -= alto;
  }

  parrafo(texto: string, opts: { size?: number; color?: ReturnType<typeof rgb>; cursiva?: boolean; negrita?: boolean } = {}) {
    const size = opts.size ?? 7.5;
    const fuente = opts.negrita
      ? this.fuentes.negrita
      : opts.cursiva
        ? this.fuentes.cursiva
        : this.fuentes.normal;
    const altoLinea = size * 1.35;

    this.envolver(texto, fuente, size, ANCHO_UTIL).forEach((l) => {
      if (!this.cabe(altoLinea)) this.nuevaPagina();
      this.bajar(altoLinea);
      this.page.drawText(l, {
        x: MARGEN_X,
        y: this.y + altoLinea - size,
        size,
        font: fuente,
        color: opts.color ?? NEGRO,
      });
    });
  }

  private dibujarCeldaFondo(x: number, y: number, ancho: number, alto: number, color: ReturnType<typeof rgb>) {
    this.page.drawRectangle({ x, y, width: ancho, height: alto, color });
  }
}

/* ------------------------------------------------------------------ */
/* Documento                                                            */
/* ------------------------------------------------------------------ */

export async function construirPdfActa(datos: DatosActa): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(datos.numero);
  doc.setAuthor("TalentoOPS IA");
  doc.setCreator("TalentoOPS IA");

  const fuentes: Fuentes = {
    normal: await doc.embedFont(StandardFonts.Helvetica),
    negrita: await doc.embedFont(StandardFonts.HelveticaBold),
    cursiva: await doc.embedFont(StandardFonts.HelveticaOblique),
  };

  const esLiquidacion = datos.tipo === "LIQUIDACION";
  const m = new Maquetador(doc, fuentes, doc.addPage([ANCHO_PAGINA, ALTO_PAGINA]));

  m.cabecera(
    esLiquidacion
      ? "ACTA DE TERMINACION FINAL"
      : `CERTIFICACION DE CUMPLIMIENTO PARCIAL No. ${datos.numero.split("-").pop()}`,
  );

  /* --- 1. Datos del contrato --- */
  m.seccion("1. DATOS DEL CONTRATO");
  m.filaClave("CIUDAD Y FECHA", `${datos.ciudad}, ${fechaLarga(datos.fechaEmision)}`);
  m.filaClave("CONTRATO No.", `${datos.contrato.numero} DEL ${fechaLarga(datos.contrato.fechaInicio)}`);
  m.filaClave("OBJETO", datos.contrato.objeto);
  m.filaClave(
    "CONTRATANTE",
    `${datos.contrato.contratante}${datos.contrato.nitContratante ? ` - NIT ${datos.contrato.nitContratante}` : ""}`,
  );
  m.filaClave("CONTRATISTA", `${datos.contrato.contratista} - C.C. ${datos.contrato.documento}`);
  m.filaClave("SUPERVISOR", datos.contrato.supervisor);
  m.filaClave("No. CDP", datos.presupuesto.cdp ?? "N/A");
  m.filaClave("No. RP", datos.presupuesto.rp ?? "N/A");
  m.filaClave("RUBRO PRESUPUESTAL", datos.presupuesto.rubro ?? "N/A");
  m.filaClave("FECHA ACTA DE INICIO", fechaLarga(datos.contrato.fechaInicio));
  m.filaClave("FECHA DE TERMINACION", fechaLarga(datos.contrato.fechaFin));
  m.filaClave("VALOR INICIAL DEL CONTRATO", moneda(datos.contrato.valorInicial));
  m.filaClave("VALOR DE ANTICIPO", datos.contrato.anticipo ? moneda(datos.contrato.anticipo) : "N/A");
  m.filaClave("VALOR ADICIONAL", datos.contrato.valorAdiciones ? moneda(datos.contrato.valorAdiciones) : "N/A");
  m.filaClave("TOTAL VALOR", moneda(datos.contrato.valorTotal));
  m.filaClave("PLAZO INICIAL", `${datos.contrato.plazoInicialDias} dias`);
  if (datos.contrato.diasSuspendidos > 0) {
    m.filaClave("SUSPENSION (TIEMPO)", `${datos.contrato.diasSuspendidos} dias`);
    m.filaClave("TOTAL EN PLAZO", `${datos.contrato.plazoInicialDias + datos.contrato.diasSuspendidos} dias`);
  }
  if (datos.periodo) {
    // El nombre de la base va en el acta: un certificado por horas que sólo
    // imprime fechas de mes se lee como si fuera calendario, y esa lectura
    // termina en discusión de pago.
    m.filaClave("BASE DEL PERIODO", datos.periodo.nombreBase);
    m.filaClave("PERIODO CERTIFICADO", datos.periodo.etiqueta);
    if (datos.periodo.proporcional) {
      m.filaClave("FORMA DE LIQUIDACION", "PRORRATEO PROPORCIONAL A HORAS CUMPLIDAS");
    }
  }

  /* --- 2. Actividades --- */
  m.seccion("2. ACTIVIDADES U OBLIGACIONES EJECUTADAS");
  m.tabla(
    [
      { encabezado: "OBLIG.", ancho: 34, alinear: "centro" },
      { encabezado: "DESCRIPCION DETALLADA DE LAS ACTIVIDADES REALIZADAS", ancho: 380 },
      { encabezado: "EVIDENCIAS O SOPORTES", ancho: 300 },
      { encabezado: "AVANCE", ancho: 60, alinear: "centro" },
    ],
    datos.actividades.map((a) => [
      String(a.orden),
      a.descripcion,
      a.evidencia,
      a.avance > 0 ? "100%" : "0%",
    ]),
  );

  /* --- 3. Observaciones --- */
  if (datos.observaciones.length) {
    m.seccion("3. OBSERVACIONES DE LA SUPERVISION");
    datos.observaciones.forEach((o, i) => m.parrafo(`${i + 1}-) ${o}`));
  }

  /* --- 4. Planillas --- */
  const nBalance = datos.planillas.length ? "5" : "4";
  const nPago = datos.planillas.length ? "6" : "5";

  if (datos.planillas.length) {
    m.seccion("4. APORTES AL SISTEMA DE SEGURIDAD SOCIAL");
    m.tabla(
      [
        { encabezado: "PLANILLA No.", ancho: 180 },
        { encabezado: "PERIODO SALUD", ancho: 140 },
        { encabezado: "PERIODO PENSION, ARL", ancho: 200 },
        { encabezado: "VALOR", ancho: 254, alinear: "der" },
      ],
      datos.planillas.map((p) => [
        p.planillaNumero,
        p.periodoSalud ?? "N/A",
        p.periodoPensionArl ?? "N/A",
        moneda(p.valor),
      ]),
    );
  }

  /* --- 5. Balance financiero --- */
  m.seccion(`${nBalance}. BALANCE FINANCIERO`);
  m.tabla(
    [
      { encabezado: "DETALLE", ancho: 300 },
      { encabezado: "VALOR", ancho: 170, alinear: "der" },
      { encabezado: "VALOR EJECUTADO", ancho: 170, alinear: "der" },
      { encabezado: "VALOR PAGADO", ancho: 134, alinear: "der" },
    ],
    [
      ...datos.balance.filas.map((f) => [
        f.detalle,
        moneda(f.valor),
        moneda(f.ejecutado),
        moneda(f.pagado),
      ]),
      [
        datos.balance.cuadra ? "SUMAS IGUALES" : "ADVERTENCIA: NO CUADRA",
        moneda(datos.balance.valorContrato),
        moneda(datos.balance.totalEjecutado),
        moneda(datos.balance.totalPagado),
      ],
    ],
  );

  /* --- 6. Disposición de pago --- */
  m.seccion(`${nPago}. DISPOSICION DE PAGO`);
  m.filaClave("REGISTRO PRESUPUESTAL", datos.presupuesto.rp ?? "N/A");
  m.filaClave("RUBRO", datos.presupuesto.rubro ?? "N/A");
  m.filaClave("VALOR A PAGAR PRESENTE ACTA", moneda(datos.valorAPagar));
  m.filaClave("VALOR A PAGAR", datos.valorLetras);
  m.filaClave(
    "PORCENTAJE DE EJECUCION",
    `${datos.porcentajeEjecucion}%${
      datos.balance.saldoPorEjecutar === 0 ? " - SE EJECUTO EL 100% DEL CONTRATO" : ""
    }`,
  );

  m.bajar(6);
  m.parrafo(datos.baseLegal, { size: 6.5, color: GRIS, cursiva: true });

  /* --- 7. Firmas --- */
  m.bajar(10);
  m.parrafo(
    "CON EL PRESENTE DOCUMENTO LA SUPERVISION CERTIFICA CON SU FIRMA EL CUMPLIMIENTO DEL OBJETO CONTRACTUAL DURANTE EL PERIODO INFORMADO.",
    { size: 7.5, negrita: true },
  );
  m.bajar(16);

  // Firma en cuatro columnas, como en el acta impresa.
  const anchoCol = ANCHO_UTIL / Math.max(datos.firmas.length, 1);
  const yFirma = 90;
  datos.firmas.forEach((f, i) => {
    const cx = MARGEN_X + anchoCol * i + anchoCol / 2;

    m.pagina.drawLine({
      start: { x: cx - anchoCol * 0.38, y: yFirma + 26 },
      end: { x: cx + anchoCol * 0.38, y: yFirma + 26 },
      thickness: 0.5,
      color: BORDE,
    });

    const nombre = seguro(f.nombre);
    m.pagina.drawText(nombre, {
      x: cx - fuentes.normal.widthOfTextAtSize(nombre, 7) / 2,
      y: yFirma + 16,
      size: 7,
      font: fuentes.negrita,
      color: NEGRO,
    });

    const cargo = seguro(f.cargo);
    m.pagina.drawText(cargo, {
      x: cx - fuentes.normal.widthOfTextAtSize(cargo, 6.5) / 2,
      y: yFirma + 7,
      size: 6.5,
      font: fuentes.normal,
      color: GRIS,
    });
  });

  return doc.save();
}
