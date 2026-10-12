"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";

/**
 * Hook único de acceso a datos.
 * Envuelve `useQuery` para que todas las pantallas compartan la misma
 * política de caché, reintentos y manejo de error (EGAN DS §10).
 */
export function useDatos<T>(
  clave: string[],
  fn: () => Promise<T>,
  opciones?: { habilitado?: boolean; staleTime?: number },
): UseQueryResult<T, Error> {
  return useQuery<T, Error>({
    queryKey: clave,
    queryFn: fn,
    enabled: opciones?.habilitado ?? true,
    staleTime: opciones?.staleTime,
  });
}

/** Convierte cualquier error en un mensaje en español listo para la UI. */
export function mensajeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Ocurrió un error inesperado. Vuelve a intentarlo.";
}
