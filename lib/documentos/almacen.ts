/**
 * Almacenamiento de los archivos originales.
 *
 * Diseño tomado del patrón de ingesta de paperless-ngx, el referente
 * self-hosted de gestión documental:
 *
 *   carpeta de entrada → hash idempotente → **original inmutable** →
 *   derivados (texto OCR, miniatura) → índice
 *
 * Aquí sólo viven los originales. Los derivados (texto extraído, campos
 * detectados) quedan en MariaDB, así que disco y base no se contradicen:
 * el disco guarda *qué llegó*, la base guarda *qué significa*.
 *
 * Decisiones que responden a las restricciones del hospital:
 *
 * - **Fuera de `public/`.** Los anexos traen cédulas, planillas y contratos de
 *   personas. No se sirven como estáticos; sólo por una ruta de API
 *   autenticada. En `public/` serían consultables por cualquiera que conozca
 *   la URL, sin sesión.
 * - **Nombre derivado del hash, no del original.** Dos personas pueden subir
 *   `contrato.docx` sin pisarse, y un nombre con `../` o caracteres raros no
 *   puede salir de la carpeta.
 * - **Idempotente.** Subir dos veces el mismo archivo no lo duplica: devuelve
 *   la misma ruta. Un doble clic o un reintento de red no ensucian el
 *   expediente.
 * - **Sin red en tiempo de ejecución.** Todo es `node:fs` local.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/** Raíz de los originales. Se resuelve contra el proyecto, nunca contra la URL. */
export const RAIZ_ALMACEN = path.join(process.cwd(), "storage", "documentos");

export interface ArchivoGuardado {
  /** SHA-256 en hex. Identidad del contenido. */
  hash: string;
  /** Ruta relativa a la raíz: es lo que se persiste en `archivoUrl`. */
  relativo: string;
  bytes: number;
  /** true si el archivo ya existía (la subida fue un reintento). */
  duplicado: boolean;
}

/** Extensiones que el sistema sabe guardar. La extracción de texto va aparte. */
export const FORMATOS_ADMITIDOS: Record<string, string> = {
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

export type Extension = keyof typeof FORMATOS_ADMITIDOS;

export const LIMITE_BYTES = 25 * 1024 * 1024; // 25 MB, holgado para lo que ve el hospital

/** Normaliza el nombre que trae el usuario: se queda sólo con el del archivo. */
export function nombreLimpio(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "documento";
  return (
    base
      // Caracteres prohibidos en nombres de Windows + controles. Ojo: no usar
      // un rango como ` -<`, que se comería también los dígitos del nombre.
      .replace(/[<>:"/\\|?*]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200) || "documento"
  );
}

export function extensionDe(nombre: string): Extension | null {
  const ext = path.extname(nombreLimpio(nombre)).toLowerCase();
  return (ext in FORMATOS_ADMITIDOS ? ext : null) as Extension | null;
}

/**
 * Guarda el archivo y devuelve su identidad.
 *
 * Se escribe primero con nombre temporal y luego se renombra: si el proceso
 * cae a mitad de escritura no queda un `.docx` a medio copiar que después
 * parezca válido porque su hash coincide.
 */
export async function guardarArchivo(
  buffer: Buffer,
  nombreOriginal: string,
): Promise<ArchivoGuardado> {
  const bytes = buffer.byteLength;
  if (bytes === 0) throw new Error("El archivo está vacío.");
  if (bytes > LIMITE_BYTES) {
    throw new Error(`El archivo pesa ${Math.round(bytes / 1048576)} MB y el límite es 25 MB.`);
  }

  const ext = extensionDe(nombreOriginal);
  if (!ext) {
    throw new Error(
      `Formato no admitido: "${path.extname(nombreOriginal) || "(sin extensión)"}". ` +
        `Admitidos: ${Object.keys(FORMATOS_ADMITIDOS).join(", ")}.`,
    );
  }

  const hash = createHash("sha256").update(buffer).digest("hex");
  const relativo = path.posix.join(hash.slice(0, 2), `${hash}${ext}`);
  const absoluto = resolver(relativo);

  const previo = await stat(absoluto).catch(() => null);
  if (previo && previo.size === bytes) {
    return { hash, relativo, bytes, duplicado: true };
  }

  await mkdir(path.dirname(absoluto), { recursive: true });
  const temporal = `${absoluto}.${process.pid}.tmp`;
  try {
    await writeFile(temporal, buffer);
    await rename(temporal, absoluto);
  } catch (e) {
    await unlink(temporal).catch(() => undefined);
    throw e;
  }

  return { hash, relativo, bytes, duplicado: false };
}

/** Lee el original. `relativo` viene de la base, no del usuario. */
export async function leerArchivo(relativo: string): Promise<Buffer> {
  return readFile(resolver(relativo));
}

export async function eliminarArchivo(relativo: string): Promise<void> {
  await unlink(resolver(relativo)).catch(() => undefined);
}

/**
 * Convierte una ruta relativa en absoluta **verificando que no escape de la
 * raíz**. La ruta viene de la base, pero una fila manipulada o un error no
 * deben permitir leer `../../Windows/win.ini`.
 */
export function resolver(relativo: string): string {
  const absoluto = path.resolve(RAIZ_ALMACEN, relativo);
  const raiz = RAIZ_ALMACEN.endsWith(path.sep) ? RAIZ_ALMACEN : RAIZ_ALMACEN + path.sep;
  if (absoluto !== RAIZ_ALMACEN && !absoluto.startsWith(raiz)) {
    throw new Error("Ruta de archivo inválida.");
  }
  return absoluto;
}

/** Tamaño legible para la UI. */
export function pesoLegible(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}
