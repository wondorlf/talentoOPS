import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  firmarSesion,
  ROLES_VISTA,
  SECRETO_DESARROLLO,
  verificarSesionToken,
  type SesionToken,
} from "@/lib/sesion-token";
import type { Rol } from "@/lib/data/tipos";

export const SESION_COOKIE = "talentops_sesion";
/** Rol que un administrador eligió para previsualizar la aplicación. */
export const VISTA_COOKIE = "talentops_vista_rol";

/**
 * `secure` sólo cuando realmente hay HTTPS delante.
 *
 * Las apps EGAN se despliegan con PM2 sobre IP (LAN/Tailscale) y puerto
 * arbitrario, sin TLS. Marcar `secure: true` en esas condiciones hace que el
 * navegador **rechace la cookie y el login deje de funcionar por completo**.
 * Por eso se deriva de `APP_URL`, igual que en EGAN-RX.
 */
export const HAY_HTTPS =
  process.env.NODE_ENV === "production" &&
  (process.env.APP_URL ?? "").startsWith("https://");

export type Sesion = Omit<SesionToken, "exp"> & {
  /** Rol principal real de la cuenta, aunque esté previsualizando otro. */
  rolReal: Rol;
  /** Todos los roles reales; sólo el administrador puede cambiar de vista. */
  rolesReales: Rol[];
  /** Rol elegido para la vista, o `null` cuando ve con sus roles reales. */
  vistaRol: Rol | null;
};

const DURACION_SEGUNDOS = 60 * 60 * 8; // 8 horas

/**
 * Secreto con el que se firma la cookie.
 *
 * En producción no hay valor por omisión: si falta o es el de ejemplo, la app
 * falla cerrada en lugar de aceptar sesiones que cualquiera podría fabricar.
 */
export function secretoSesion(): string {
  const secreto = process.env.SESSION_SECRET;
  if (secreto && secreto.length >= 32 && secreto !== "cambia-este-secreto") return secreto;
  if (process.env.NODE_ENV !== "production") {
    return SECRETO_DESARROLLO;
  }
  throw new Error(
    "SESSION_SECRET no está configurado (mínimo 32 caracteres). Configúralo antes de iniciar la app.",
  );
}

/**
 * Crea la sesión en cookie httpOnly firmada.
 * Un solo lugar donde se define: si cambia el modelo de sesión, sólo cambia aquí.
 */
export async function crearSesion(sesion: Omit<SesionToken, "exp">) {
  const exp = Math.floor(Date.now() / 1000) + DURACION_SEGUNDOS;
  const token = await firmarSesion({ ...sesion, exp }, secretoSesion());
  const store = await cookies();
  store.set(SESION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: HAY_HTTPS,
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
  // Cada inicio de sesión arranca con la vista real de la cuenta.
  store.delete(VISTA_COOKIE);
}

/** Lee y verifica la sesión; `null` si no existe, está alterada o venció. */
export async function leerSesion(): Promise<Sesion | null> {
  const store = await cookies();
  const datos = await verificarSesionToken(store.get(SESION_COOKIE)?.value, secretoSesion());
  if (!datos) return null;

  const rolesReales = datos.roles;
  const solicitada = store.get(VISTA_COOKIE)?.value as Rol | undefined;

  // La vista reducida es un privilegio de administrador: la cookie sola no
  // sirve si la sesión firmada no tiene ADMIN entre sus roles reales.
  const vistaRol =
    rolesReales.includes("ADMIN") &&
    solicitada &&
    solicitada !== "ADMIN" &&
    ROLES_VISTA.includes(solicitada)
      ? solicitada
      : null;

  return {
    usuarioId: datos.usuarioId,
    nombre: datos.nombre,
    email: datos.email,
    rol: vistaRol ?? datos.rol,
    roles: vistaRol ? [vistaRol] : rolesReales,
    rolReal: datos.rol,
    rolesReales,
    vistaRol,
  };
}

export async function borrarSesion() {
  const store = await cookies();
  store.delete(SESION_COOKIE);
  store.delete(VISTA_COOKIE);
}

/** Respuesta JSON estandarizada de error para la API. */
export function errorApi(mensaje: string, status = 400) {
  return NextResponse.json({ ok: false, error: mensaje }, { status });
}
