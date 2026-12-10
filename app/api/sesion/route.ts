import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/data/prisma";
import {
  hashearContrasena,
  necesitaRehash,
  verificarContrasena,
} from "@/lib/seguridad/password";
import { borrarSesion, crearSesion, errorApi, leerSesion } from "@/lib/sesion";
import { ROLES_VISTA } from "@/lib/sesion-token";
import type { Rol } from "@/lib/data/tipos";

const ROLES_VALIDOS: Rol[] = ROLES_VISTA;

/**
 * Orden en que se elige el rol "principal" cuando una cuenta tiene varios.
 * Manda el de mayor alcance para que la navegación inicial sea la útil.
 */
const PRIORIDAD_ROL: Rol[] = [
  "ADMIN",
  "GERENCIA",
  "JURIDICO",
  "TALENTO_HUMANO",
  "SECRETARIA",
  "SUPERVISOR",
  "CONTRATISTA",
];

/**
 * Hash de descarte: se verifica contra él cuando el correo no existe para que
 * el tiempo de respuesta no revele qué cuentas están registradas.
 */
const HASH_DESCARTE =
  "$argon2id$v=19$m=19456,t=2,p=1$gZjS6G8USMI31+OEY90NDg$5ieYv0qZUtEr6/OKucb/YmtE7mFrFHzV+WuDlfcb4ig";

const esquema = z.object({
  email: z.string().trim().email("Correo inválido.").max(160),
  password: z.string().min(1, "Ingresa tu contraseña.").max(200),
});

const MAX_INTENTOS = 5;
const VENTANA_MS = 15 * 60 * 1000;

interface Intento {
  fallos: number;
  desde: number;
}

const intentos = new Map<string, Intento>();

function ipDe(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) return reenviada.split(",")[0]!.trim().slice(0, 45);
  return request.headers.get("x-real-ip")?.slice(0, 45) ?? "local";
}

function bloqueado(clave: string): boolean {
  const intento = intentos.get(clave);
  if (!intento) return false;
  if (Date.now() - intento.desde > VENTANA_MS) {
    intentos.delete(clave);
    return false;
  }
  return intento.fallos >= MAX_INTENTOS;
}

function registrarFallo(clave: string) {
  const actual = intentos.get(clave);
  if (!actual || Date.now() - actual.desde > VENTANA_MS) {
    intentos.set(clave, { fallos: 1, desde: Date.now() });
  } else {
    actual.fallos += 1;
  }
}

async function auditar(
  usuarioId: number | null,
  accion: string,
  detalle: unknown,
  ip: string,
) {
  try {
    await prisma.auditoria.create({
      data: {
        usuarioId,
        accion,
        entidad: "usuario",
        entidadId: usuarioId,
        detalle: detalle as object,
        ip,
      },
    });
  } catch {
    // La auditoría nunca debe tumbar el inicio de sesión.
  }
}

/**
 * POST /api/sesion → inicia sesión.
 *
 * Valida correo + contraseña contra `usuarios.password_hash` (Argon2id),
 * toma los roles reales de `usuario_rol` y firma la cookie de sesión.
 * Máximo 5 intentos fallidos por IP cada 15 minutos.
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

  const email = parsed.data.email.toLowerCase();
  const ip = ipDe(request);

  if (bloqueado(ip)) {
    return errorApi("Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.", 429);
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email },
    include: { roles: { include: { rol: true } } },
  });

  const claveValida = await verificarContrasena(
    parsed.data.password,
    usuario?.passwordHash ?? HASH_DESCARTE,
  );
  const puedeEntrar = Boolean(usuario?.activo) && claveValida;

  if (!usuario || !puedeEntrar) {
    registrarFallo(ip);
    await auditar(usuario?.id ?? null, "LOGIN_FALLIDO", { email }, ip);
    return errorApi("Correo o contraseña incorrectos.", 401);
  }

  const roles = usuario.roles
    .filter((r) => r.rol.activo)
    .map((r) => r.rol.codigo as Rol)
    .filter((codigo) => ROLES_VALIDOS.includes(codigo));

  if (roles.length === 0) {
    return errorApi("Tu cuenta no tiene un rol activo. Contacta al administrador.", 403);
  }

  const principal = PRIORIDAD_ROL.find((r) => roles.includes(r))!;

  // Rehash transparente si el hash guardado quedó por debajo del costo actual.
  if (necesitaRehash(usuario.passwordHash)) {
    try {
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { passwordHash: await hashearContrasena(parsed.data.password) },
      });
    } catch {
      // Si falla el rehash, la sesión sigue siendo válida con el hash anterior.
    }
  }

  intentos.delete(ip);
  await crearSesion({
    usuarioId: usuario.id,
    nombre: `${usuario.nombres} ${usuario.apellidos}`.trim(),
    email: usuario.email,
    rol: principal,
    roles,
  });
  await auditar(usuario.id, "INICIAR_SESION", { rol: principal }, ip);

  return NextResponse.json({ ok: true, rol: principal, roles });
}

/** GET /api/sesion → sesión actual, para que la UI sepa qué puede mostrar. */
export async function GET() {
  const sesion = await leerSesion();
  if (!sesion) return errorApi("No hay sesión activa.", 401);
  return NextResponse.json({ ok: true, sesion });
}

/** DELETE /api/sesion → cierra la sesión y deja rastro en auditoría. */
export async function DELETE(request: Request) {
  const sesion = await leerSesion().catch(() => null);
  if (sesion) {
    await auditar(sesion.usuarioId, "CERRAR_SESION", null, ipDe(request));
  }
  await borrarSesion();
  return NextResponse.json({ ok: true });
}
