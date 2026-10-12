import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Rol } from "@/lib/data/tipos";

export const SESION_COOKIE = "talentops_sesion";

export interface Sesion {
  nombre: string;
  email: string;
  rol: Rol;
}

const DURACION_SEGUNDOS = 60 * 60 * 8; // 8 horas

/**
 * Crea la sesión en cookie httpOnly.
 * Un solo lugar donde se define: si cambia el modelo de sesión, sólo cambia aquí.
 */
export async function crearSesion(sesion: Sesion) {
  const store = await cookies();
  store.set(SESION_COOKIE, JSON.stringify(sesion), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACION_SEGUNDOS,
  });
}

/** Lee la sesión; `null` si no existe o está mal formada. */
export async function leerSesion(): Promise<Sesion | null> {
  const store = await cookies();
  const raw = store.get(SESION_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Sesion;
    if (!parsed?.rol || !parsed?.nombre) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function borrarSesion() {
  const store = await cookies();
  store.delete(SESION_COOKIE);
}

/** Respuesta JSON estandarizada de error para la API. */
export function errorApi(mensaje: string, status = 400) {
  return NextResponse.json({ ok: false, error: mensaje }, { status });
}
