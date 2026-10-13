/**
 * Extracción del texto nativo de un archivo.
 *
 * Regla del proyecto, derivada de lo medido sobre los anexos reales del
 * contrato 113 (4 de 8 PDFs sin capa de texto) y del ciclo de cobro CTO-056
 * (5 de 5 escaneados):
 *
 *   **siempre intentar primero el texto nativo y recurrir a OCR sólo si sale
 *   vacío.**
 *
 * Correr OCR sobre un PDF que ya tiene texto no aporta nada y encima empeora
 * la calidad (Tesseract sobre texto renderizado introduce errores), además de
 * costar tiempo en CPU. Este módulo sólo decide si hay texto y de dónde;
 * el OCR queda como paso posterior y opcional.
 *
 * Sin dependencias de red en tiempo de ejecución: mammoth, unpdf y exceljs
 * son JS puro con sus binarios ya instalados.
 */

import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { extensionDe } from "./almacen";

export interface TextoDocumento {
  /** Texto con el que se puede analizar. Cadena vacía si no lo hay. */
  texto: string;
  /** Cantidad de páginas, cuando el formato la tiene. */
  paginas: number | null;
  /**
   * true cuando el archivo existe pero no tiene capa de texto: PDF escaneado
   * o imagen. Es la señal de que hay que correr OCR.
   */
  requiereOcr: boolean;
  /**
   * true cuando el formato no se puede leer en absoluto (Word 97 `.doc`).
   * Se distingue de `requiereOcr` porque OCR no ayudaría: hay que convertir
   * el archivo.
   */
  noLegible: boolean;
  /** Explicación accionable para quien sube el archivo. */
  advertencia?: string;
  /** Qué motor sacó el texto. `null` si no hubo texto. */
  motor: "mammoth" | "pdfjs" | "exceljs" | "texto plano" | "rtf" | null;
}

const VACIO: TextoDocumento = {
  texto: "",
  paginas: null,
  requiereOcr: false,
  noLegible: false,
  motor: null,
};

/**
 * Extrae el texto del buffer.
 *
 * No lanza por formatos no soportados: devuelve `noLegible` con una
 * advertencia, porque el archivo de todos modos debe conservarse en el
 * expediente aunque no se pueda analizar.
 */
export async function extraerTexto(buffer: Buffer, nombre: string): Promise<TextoDocumento> {
  const ext = extensionDe(nombre);

  try {
    switch (ext) {
      case ".docx":
        return await deDocx(buffer);
      case ".pdf":
        return await dePdf(buffer);
      case ".xlsx":
        return await deXlsx(buffer);
      case ".txt":
        return { ...VACIO, texto: buffer.toString("utf8"), motor: "texto plano" };
      case ".rtf":
        return { ...VACIO, texto: deRtf(buffer.toString("latin1")), motor: "rtf" };
      case ".doc":
        return {
          ...VACIO,
          noLegible: true,
          advertencia:
            "Word 97-2003 (.doc) no se puede leer automáticamente. Abra el archivo en Word " +
            "y guárdelo como .docx o PDF, o escanéelo a PDF si es en papel.",
        };
      case null:
        return {
          ...VACIO,
          noLegible: true,
          advertencia: `Formato desconocido para "${nombre}".`,
        };
      case ".png":
      case ".jpg":
      case ".jpeg":
      case ".tif":
      case ".tiff":
        return { ...VACIO, requiereOcr: true, advertencia: "Imagen: requiere OCR." };
      default:
        return { ...VACIO, noLegible: true };
    }
  } catch (e) {
    return {
      ...VACIO,
      noLegible: true,
      advertencia: `No se pudo leer el archivo: ${(e as Error).message}`,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Formatos                                                            */
/* ------------------------------------------------------------------ */

async function deDocx(buffer: Buffer): Promise<TextoDocumento> {
  // `mammoth` sólo acepta `buffer` o `path`; hay que pasarlo como buffer.
  const { value } = await mammoth.extractRawText({ buffer });
  const texto = normalizar(value);
  const vacio = texto.replace(/\s/g, "").length < 20;
  return {
    texto,
    paginas: null,
    requiereOcr: vacio,
    noLegible: false,
    motor: vacio ? null : "mammoth",
    ...(vacio
      ? { advertencia: "El documento Word no contiene texto (¿está en imágenes?)." }
      : {}),
  };
}

async function dePdf(buffer: Buffer): Promise<TextoDocumento> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const bruto = Array.isArray(text) ? text.join("\n\n") : String(text ?? "");
  const texto = normalizar(bruto);
  const vacio = texto.replace(/\s/g, "").length < 20;

  return {
    texto,
    paginas: totalPages,
    requiereOcr: vacio,
    noLegible: false,
    motor: vacio ? null : "pdfjs",
    ...(vacio
      ? { advertencia: "PDF escaneado sin capa de texto: necesita OCR." }
      : {}),
  };
}

async function deXlsx(buffer: Buffer): Promise<TextoDocumento> {
  // Las actas de liquidación reales del hospital son .xlsx, así que recibir
  // uno de vuelta es esperable: se vuelcan las celdas de la primera hoja.
  const ExcelJS = await import("exceljs");
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load(buffer as unknown as ArrayBuffer);

  const hoja = libro.worksheets[0];
  if (!hoja) return { ...VACIO, texto: "" };

  const filas: string[] = [];
  hoja.eachRow((fila) => {
    const celdas = fila.values as unknown[];
    const linea = celdas
      .slice(1) // exceljs indexa desde 1
      .map((v) => (v === null || v === undefined ? "" : String(v)))
      .filter((v) => v.trim() !== "")
      .join(" | ");
    if (linea.trim()) filas.push(linea);
  });

  const texto = normalizar(filas.join("\n"));
  return {
    texto,
    paginas: null,
    requiereOcr: false,
    noLegible: false,
    motor: "exceljs",
  };
}

/**
 * Texto plano desde RTF. Cubre el 90% de lo que exporta Word: grupos de
 * formato, escapados hex con `\'xx` y palabras de control.
 */
function deRtf(bruto: string): string {
  return normalizar(
    bruto
      .replace(/\r\n/g, "\n")
      // saltos de línea explícitos
      .replace(/\\par[d]?\b/g, "\n")
      .replace(/\\line\b/g, "\n")
      .replace(/\\tab\b/g, "\t")
      // \'hh = byte latin1
      .replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      // \\u1234 ?  (unicode con carácter de reemplazo)
      .replace(/\\u(-?\d+)\s*\??/g, (_, n) => {
        const cp = Number(n);
        return cp < 0 ? String.fromCharCode(cp + 65536) : String.fromCodePoint(cp);
      })
      // \\symbol... {}
      .replace(/\\[*][a-z]+-?\d* ?/g, "")
      // llaves y barra de escape
      .replace(/[{}]/g, "")
      .replace(/\\\\/g, "\\")
      .replace(/\\[a-zA-Z]+\d*(-\d+)?\s?/g, ""),
  );
}

/* ------------------------------------------------------------------ */

/**
 * Unifica el texto sin romper la estructura.
 *
 * Los PDF con tablas llegan con un `|` por separador de celda — asÍ aparecen
 * `CONTRATO No. | 019 DE 2025` — y ese pipe estorba a las expresiones
 * regulares. Se colapsa a espacio, pero **se conservan los saltos de línea**:
 * son los que permiten asociar una etiqueta con el valor de su misma fila.
 */
export function normalizar(texto: string): string {
  return texto
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\| */g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
