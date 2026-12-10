import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/data/prisma";
import { errorApi, HAY_HTTPS, leerSesion, VISTA_COOKIE } from "@/lib/sesion";
import { ROLES_VISTA } from "@/lib/sesion-token";
import type { Rol } from "@/lib/data/tipos";

/**
 * POST /api/sesion/vista → un administrador elige con qué rol ver la app.
 *
 * La cookie sólo guarda la preferencia de vista. El servidor la ignora salvo
 * que la sesión firmada tenga ADMIN entre sus roles reales, de modo que no es
 * una forma de escalar permisos: sólo de reducirlos temporalmente.
 */
const esquema = z.object({
  rol: z
    .string()
    .trim()
    .refine((v): v is Rol => ROLES_VISTA.includes(v as Rol), "Rol inválido."),
});

const DURACION_SEGUNDOS = 60 * 60 * 8;

export async function POST(request: Request) {
  const sesion = await leerSesion();
  if (!sesion) return errorApi("Sesión requerida o vencida.", 401);
  if (!sesion.rolesReales.includes("ADMIN")) {
    return errorApi("Sólo un administrador puede cambiar de vista.", 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorApi("Cuerpo de la petición inválido.");
  }

  const parsed = esquema.safeParse(body);
  if (!parsed.success) {
    return errorApi(parsed.error.issues[0]?.message ?? "Rol inválido.");
  }

  const rol = parsed.data.rol;
  const respuesta = NextResponse.json({
    ok: true,
    // ADMIN es la vista real: se borra la preferencia.
    vistaRol: rol === "ADMIN" ? null : rol,
  });

  if (rol === "ADMIN") {
    respuesta.cookies.delete(VISTA_COOKIE);
  } else {
    respuesta.cookies.set(VISTA_COOKIE, rol, {
      httpOnly: true,
      sameSite: "lax",
      secure: HAY_HTTPS,
      path: "/",
      maxAge: DURACION_SEGUNDOS,
    });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 45) ??
    request.headers.get("x-real-ip")?.slice(0, 45) ??
    "local";

  try {
    await prisma.auditoria.create({
      data: {
        usuarioId: sesion.usuarioId,
        accion: "CAMBIAR_VISTA",
        entidad: "usuario",
        entidadId: sesion.usuarioId,
        detalle: { rol },
        ip,
      },
    });
  } catch {
    // La auditoría no debe impedir volver a la vista normal.
  }

  return respuesta;
}
