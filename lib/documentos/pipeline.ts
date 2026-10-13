/**
 * Pipeline de ingesta de un documento.
 *
 *   buffer → guardar original → texto nativo → extraer campos →
 *   clasificar → proponer contrato
 *
 * En ese orden y sin saltos. Cada paso puede fallar sin abortar los
 * anteriores: un PDF escaneado igual se guarda y queda marcado `SIN_TEXTO`
 * para OCR después; un `.doc` de Word 97 se guarda y queda `ILEGIBLE` con la
 * instrucción de convertirlo. **El original nunca se descarta por no poder
 * analizarse** — de hecho, conservarlo es el 90% del valor del expediente.
 *
 * El OCR no está cableado todavía (queda `tesseract.js` con el modelo `spa`
 * servido en local, porque la red no tiene internet garantizado). El diseño
 * ya deja el hueco: `requiereOcr` y `SIN_TEXTO` son la señal que consume el
 * paso que lo agregue.
 */

import type { ArchivoGuardado } from "./almacen";
import { guardarArchivo, nombreLimpio } from "./almacen";
import { clasificar, type Clasificacion } from "./clasificar";
import { confianzaPromedio, extraerCampos, type CamposDocumento } from "./extraer";
import { extraerTexto, type TextoDocumento } from "./texto";
import { mejorCandidato, type CandidatoContrato } from "./vincular";

/**
 * Cómo quedó el documento después del análisis. Es un estado de dominio, no
 * el enum de Prisma: el módulo se puede probar sin tocar la base.
 */
export type EstadoProcesado = "PENDIENTE" | "SIN_TEXTO" | "ILEGIBLE";

export interface DocumentoProcesado {
  guardado: ArchivoGuardado;
  nombreOriginal: string;
  mimeType: string;
  texto: TextoDocumento;
  clasificacion: Clasificacion;
  campos: CamposDocumento;
  confianza: number | null;
  candidato: CandidatoContrato | null;
  estado: EstadoProcesado;
  /** Instrucción accionable para quien subió el archivo, si la hay. */
  advertencia?: string;
}

export async function procesarDocumento(
  buffer: Buffer,
  nombreOriginal: string,
): Promise<DocumentoProcesado> {
  const nombre = nombreLimpio(nombreOriginal);

  // 1. El original entra primero, siempre. Si los pasos siguientes fallan,
  //    el archivo ya está a salvo y no hay que pedirlo de nuevo.
  const guardado = await guardarArchivo(buffer, nombre);

  // 2. Texto nativo. Nunca OCR por defecto.
  const texto = await extraerTexto(buffer, nombre);

  // 3. Análisis. Sólo si hay texto — sobre cadena vacía no hay nada que
  //    extraer y los patrones devolverían hallazgos de ruido.
  const conTexto = texto.texto.trim().length >= 20;
  const campos = conTexto ? extraerCampos(texto.texto) : { hallazgos: [] };
  const clasificacion = clasificar(texto.texto, nombre);

  // 4. ¿A qué contrato pertenece?
  //    Sólo se propone si el número salió con confianza razonable: el caso
  //    típico de falso positivo es una lista de chequeo, que trae un
  //    "No. De Contrato:" de encabezado de columna sin número real detrás.
  const candidato =
    campos.numeroContrato && campos.numeroContrato.confianza >= 0.8
      ? await mejorCandidato(campos.numeroContrato)
      : null;

  const estado: EstadoProcesado = texto.noLegible
    ? "ILEGIBLE"
    : texto.requiereOcr
      ? "SIN_TEXTO"
      : "PENDIENTE";

  return {
    guardado,
    nombreOriginal: nombre,
    mimeType: mimeDe(nombre),
    texto,
    clasificacion,
    campos,
    confianza: confianzaPromedio(campos),
    candidato,
    estado,
    ...(texto.advertencia ? { advertencia: texto.advertencia } : {}),
  };
}

const MIME_POR_EXT: Record<string, string> = {
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".doc": "application/msword",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".rtf": "application/rtf",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
};

function mimeDe(nombre: string): string {
  const punto = nombre.lastIndexOf(".");
  return (punto >= 0 ? MIME_POR_EXT[nombre.slice(punto).toLowerCase()] : null) ?? "application/octet-stream";
}
