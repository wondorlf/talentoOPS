import { NextResponse, type NextRequest } from "next/server";
import {
  ROLES_VISTA,
  SECRETO_DESARROLLO,
  verificarSesionToken,
} from "@/lib/sesion-token";
import { PERMISOS_MODULO } from "@/lib/permisos";
import type { Rol } from "@/lib/data/tipos";

const SESION_COOKIE = "talentops_sesion";
const VISTA_COOKIE = "talentops_vista_rol";

/**
 * Qué roles pueden entrar a cada módulo.
 *
 * La navegación lateral ya oculta los ítems, pero ocultar no es proteger:
 * escribir la URL a mano entraba igual. La lista vive en `lib/permisos.ts`
 * para que la matriz de Configuración muestre la misma regla que se aplica.
 */

function secreto(): string {
  const valor = process.env.SESSION_SECRET;
  if (valor && valor.length >= 32 && valor !== "cambia-este-secreto") return valor;
  return process.env.NODE_ENV === "production" ? "" : SECRETO_DESARROLLO;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const clave = secreto();

  // Sin secreto en producción la app falla cerrada: nadie entra.
  if (!clave) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { ok: false, error: "El servidor no tiene SESSION_SECRET configurado." },
        { status: 500 },
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const sesion = await verificarSesionToken(
    request.cookies.get(SESION_COOKIE)?.value,
    clave,
  );

  // La API de sesión es la única que se atiende sin sesión previa.
  if (pathname === "/api/sesion") return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    if (!sesion) {
      return NextResponse.json(
        { ok: false, error: "Sesión requerida o vencida." },
        { status: 401 },
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (sesion) return NextResponse.redirect(new URL("/dashboard", request.url));
    return NextResponse.next();
  }

  if (!pathname.startsWith("/dashboard")) return NextResponse.next();

  if (!sesion) {
    const url = new URL("/login", request.url);
    url.searchParams.set("motivo", "sesion");
    return NextResponse.redirect(url);
  }

  const regla = PERMISOS_MODULO.find((p) => pathname.startsWith(p.prefijo));
  if (regla) {
    // Un administrador puede previsualizar otro rol; sólo él puede hacerlo.
    const solicitada = request.cookies.get(VISTA_COOKIE)?.value as Rol | undefined;
    const rolEfectivo =
      sesion.roles.includes("ADMIN") &&
      solicitada &&
      solicitada !== "ADMIN" &&
      ROLES_VISTA.includes(solicitada)
        ? solicitada
        : sesion.rol;

    if (!regla.roles.includes(rolEfectivo)) {
      const url = new URL("/dashboard", request.url);
      url.searchParams.set("acceso", "denegado");
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/api/:path*"],
};
