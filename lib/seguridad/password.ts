import { hash, verify } from "@node-rs/argon2";

/**
 * Almacenamiento de contraseñas — **Argon2id obligatorio**.
 *
 * Regla del EGAN Design System (§14.4, Nivel A): toda nueva autenticación usa
 * Argon2id. No bcrypt, no SHA, nada propio.
 *
 * Parámetros tomados del OWASP Password Storage Cheat Sheet:
 *   m = 19456 KiB (19 MiB) · t = 2 · p = 1
 * OWASP también indica que bcrypt queda relegado a sistemas legados donde
 * Argon2 no está disponible, de modo que no se usa en código nuevo.
 *
 * `@node-rs/argon2` trae binarios precompilados (incluido win32-x64-msvc),
 * así que no requiere node-gyp ni compilación en el servidor.
 *
 * Sobre la variante: `Algorithm` del paquete está declarada como `const enum`
 * ambiental y no puede leerse con `isolatedModules`. La variante se fija por
 * omisión (Argon2id es el default del paquete) y se **verifica en runtime**
 * contra el prefijo `$argon2id`, de modo que una variante más débil
 * (`$argon2i`, `$argon2d`) no se guarda ni se acepta.
 */

/** Costos mínimos aceptables según OWASP. La variante es Argon2id por default. */
export const PARAMETROS_ARGON2 = {
  memoryCost: 19_456, // KiB (19 MiB)
  timeCost: 2,
  parallelism: 1,
} as const;

/**
 * Hashea una contraseña en claro.
 *
 * El salt y la longitud los genera la librería y viajan dentro del hash, por
 * lo que no hay que gestionarlos. Lanza si el resultado no fuera Argon2id.
 */
export async function hashearContrasena(clave: string): Promise<string> {
  const resultado = await hash(clave, PARAMETROS_ARGON2);
  if (!esArgon2id(resultado)) {
    throw new Error("El hasheo no produjo Argon2id; se rechaza guardar.");
  }
  return resultado;
}

/**
 * Compara una contraseña en claro contra un hash almacenado.
 *
 * Devuelve `false` —nunca lanza— cuando el hash no es Argon2id, lo que permite
 * detectar contraseñas legadas sin tumbar el login.
 */
export async function verificarContrasena(
  clave: string,
  hashAlmacenado: string,
): Promise<boolean> {
  if (!hashAlmacenado) return false;
  if (!esArgon2id(hashAlmacenado)) return false;
  try {
    return await verify(hashAlmacenado, clave, PARAMETROS_ARGON2);
  } catch {
    return false;
  }
}

/**
 * ¿El hash es Argon2id?
 *
 * Se exige la variante `id`, no cualquier Argon2: `$argon2i` y `$argon2d` son
 * más débiles frente a ataques laterales y a GPU respectivamente.
 */
export function esArgon2id(hashAlmacenado: string): boolean {
  return hashAlmacenado.startsWith("$argon2id$");
}

/**
 * ¿Conviene re-hashear este hash al verificarlo?
 *
 * Sirve para hacer **rehash transparente en el login**: se verifica con el
 * algoritmo viejo y se guarda el resultado nuevo sin pedirle nada al usuario.
 * Devuelve `true` también si el hash usa una variante o costos por debajo del
 * mínimo.
 */
export function necesitaRehash(hashAlmacenado: string): boolean {
  if (!esArgon2id(hashAlmacenado)) return true;
  const m = /m=(\d+)/.exec(hashAlmacenado);
  const t = /t=(\d+)/.exec(hashAlmacenado);
  if (!m || !t) return true;
  return (
    Number(m[1]) < PARAMETROS_ARGON2.memoryCost ||
    Number(t[1]) < PARAMETROS_ARGON2.timeCost
  );
}
