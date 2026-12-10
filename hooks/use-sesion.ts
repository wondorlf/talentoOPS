"use client";

import { useDatos } from "@/hooks/use-datos";
import type { Sesion } from "@/lib/sesion";

/**
 * Sesión actual vista desde el cliente.
 *
 * La cookie es httpOnly, así que el navegador no puede leerla: la UI pregunta
 * al servidor qué roles tiene la persona y con eso muestra u oculta acciones.
 * Ocultar no es proteger — cada Server Action vuelve a verificar el rol —,
 * pero evita ofrecer botones que van a fallar.
 */
export function useSesion() {
  return useDatos<Sesion | null>(["sesion"], async () => {
    const res = await fetch("/api/sesion");
    if (!res.ok) return null;
    const cuerpo = (await res.json()) as { sesion?: Sesion };
    return cuerpo.sesion ?? null;
  });
}
