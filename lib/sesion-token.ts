import type { Rol } from "@/lib/data/tipos";

/**
 * Token de sesión firmado (HMAC-SHA256).
 *
 * La cookie **no puede ser JSON plano**: cualquiera podría editarla y decir que
 * es ADMIN. Aquí vive el formato y la verificación, con Web Crypto, de modo
 * que el mismo código sirve en el runtime de Node (Server Components y Route
 * Handlers) y en el middleware (edge).
 *
 * Formato: `v1.<cuerpo-base64url>.<firma-base64url>`.
 * El cuerpo lleva `exp` (epoch en segundos); la firma cubre sólo el cuerpo,
 * nunca el prefijo de versión.
 */

export interface SesionToken {
  usuarioId: number;
  nombre: string;
  email: string;
  rol: Rol;
  /** Todos los roles activos del usuario, para permisos finos. */
  roles: Rol[];
  /** Expiración en segundos desde epoch. */
  exp: number;
}

/** Secreto de desarrollo; en producción `SESSION_SECRET` es obligatorio. */
export const SECRETO_DESARROLLO = "talentoops-dev-solamente-no-usar-en-produccion";

/**
 * Roles que existen en la app.
 *
 * Vive aquí (módulo seguro para edge) porque lo necesitan el middleware, la
 * lectura de sesión y la API de login/vista. El orden es el de la matriz de
 * permisos, no una jerarquía.
 */
export const ROLES_VISTA: Rol[] = [
  "SECRETARIA",
  "TALENTO_HUMANO",
  "SUPERVISOR",
  "JURIDICO",
  "GERENCIA",
  "CONTRATISTA",
  "ADMIN",
];

const encoder = new TextEncoder();

function aBase64Url(bytes: Uint8Array): string {
  let binario = "";
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64Url(texto: string): Uint8Array<ArrayBuffer> {
  const relleno = "=".repeat((4 - (texto.length % 4)) % 4);
  const binario = atob(texto.replace(/-/g, "+").replace(/_/g, "/") + relleno);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function importarClave(secreto: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function firmarSesion(datos: SesionToken, secreto: string): Promise<string> {
  const cuerpo = aBase64Url(encoder.encode(JSON.stringify(datos)));
  const firma = new Uint8Array(
    await crypto.subtle.sign("HMAC", await importarClave(secreto), encoder.encode(cuerpo)),
  );
  return `v1.${cuerpo}.${aBase64Url(firma)}`;
}

/**
 * Verifica firma y expiración. Devuelve `null` ante cualquier anomalía: token
 * truncado, firma inválida, versión desconocida o sesión vencida.
 */
export async function verificarSesionToken(
  token: string | undefined,
  secreto: string,
): Promise<SesionToken | null> {
  if (!token) return null;

  const partes = token.split(".");
  if (partes.length !== 3 || partes[0] !== "v1") return null;

  try {
    const valida = await crypto.subtle.verify(
      "HMAC",
      await importarClave(secreto),
      deBase64Url(partes[2]),
      encoder.encode(partes[1]),
    );
    if (!valida) return null;

    const datos = JSON.parse(new TextDecoder().decode(deBase64Url(partes[1]))) as SesionToken;
    if (!datos || typeof datos.exp !== "number" || datos.exp * 1000 <= Date.now()) return null;
    if (!datos.usuarioId || !datos.rol || !Array.isArray(datos.roles)) return null;

    return datos;
  } catch {
    return null;
  }
}
