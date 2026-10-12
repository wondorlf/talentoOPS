import { NextResponse } from "next/server";
import { z } from "zod";
import { crearSesion, borrarSesion, errorApi } from "@/lib/sesion";
import type { Rol } from "@/lib/data/tipos";

const ROLES_VALIDOS: Rol[] = [
  "CONTRATISTA",
  "SECRETARIA",
  "TALENTO_HUMANO",
  "SUPERVISOR",
  "JURIDICO",
  "GERENCIA",
  "ADMIN",
];

const esquema = z.object({
  nombre: z.string().min(3, "Ingresa tu nombre completo."),
  email: z.string().email("Correo inválido."),
  rol: z.enum(ROLES_VALIDOS as [Rol, ...Rol[]], {
    message: "Selecciona un rol.",
  }),
});

/**
 * POST /api/sesion  → crea la sesión.
 * DELETE /api/sesion → cierra la sesión.
 *
 * Demo: no valida credenciales todavía; en producción aquí entra
 * verificación de contraseña + hashes (bcrypt/argon2) + rate limiting.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorApi("Cuerpo de la petición inválido.");
  }

  const parsed = esquema.safeParse(body);
  if (!parsed.success) {
    return errorApi(parsed.error.issues[0]?.message ?? "Datos inválidos.");
  }

  await crearSesion({
    nombre: parsed.data.nombre.trim(),
    email: parsed.data.email.trim().toLowerCase(),
    rol: parsed.data.rol,
  });

  return NextResponse.json({ ok: true, rol: parsed.data.rol });
}

export async function DELETE() {
  await borrarSesion();
  return NextResponse.json({ ok: true });
}
