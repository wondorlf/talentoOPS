"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, FieldError, FormHint } from "@/components/ui/label";
import { Alert } from "@/components/shared/alert";
import { Logo } from "@/components/layout/logo";
import type { Rol } from "@/lib/data/tipos";

const ROLES: { valor: Rol; label: string }[] = [
  { valor: "SUPERVISOR", label: "Supervisor de contrato" },
  { valor: "TALENTO_HUMANO", label: "Talento Humano" },
  { valor: "SECRETARIA", label: "Secretaría" },
  { valor: "JURIDICO", label: "Jurídico" },
  { valor: "GERENCIA", label: "Gerencia" },
  { valor: "ADMIN", label: "Administrador" },
  { valor: "CONTRATISTA", label: "Contratista OPS" },
];

export default function PaginaLogin() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState<Rol>("SUPERVISOR");
  const [errores, setErrores] = useState<{ nombre?: string; email?: string }>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrores({});
    setErrorServidor(null);

    const nuevos: { nombre?: string; email?: string } = {};
    if (nombre.trim().length < 3) nuevos.nombre = "Ingresa tu nombre completo.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nuevos.email = "Correo inválido.";
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: nombre.trim(), email: email.trim(), rol }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorServidor(data?.error ?? "No fue posible iniciar sesión.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorServidor("Sin conexión con el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Panel de marca */}
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-slate-900 p-12 lg:flex">
        <div
          aria-hidden="true"
          className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"
        />
        <div className="relative">
          <Logo invertido />
        </div>
        <div className="relative max-w-md">
          <p className="eyebrow text-blue-300">Hospital de Tauramena · Casanare</p>
          <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl">
            Del folder físico al acta lista.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Gestión inteligente del talento humano por contratos de prestación de servicios:
            radicación con IA, checklists diferenciados, cálculo del % de ejecución y actas
            prellenadas con revisión humana.
          </p>
          <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-400" aria-hidden="true" />
            <p className="text-xs text-slate-300">
              La IA <strong className="text-white">sugiere</strong>; el funcionario{" "}
              <strong className="text-white">decide y firma</strong>. Toda salida es editable y
              trazable, conforme a la Ley 1581 de 2012.
            </p>
          </div>
        </div>
        <p className="relative text-[10px] uppercase tracking-widest text-slate-500">
          Nuevas Tecnologías · Ingeniería de Sistemas
        </p>
      </aside>

      {/* Formulario */}
      <main className="flex flex-1 items-center justify-center bg-slate-50 px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>

          <p className="eyebrow">Acceso al sistema</p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-slate-500">
            Ingresa con tu cuenta institucional para continuar.
          </p>

          {errorServidor && (
            <Alert tipo="danger" title="No se pudo iniciar sesión" className="mt-5">
              {errorServidor}
            </Alert>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="nombre" required>
                Nombre completo
              </Label>
              <Input
                id="nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Felipe Gómez Ríos"
                invalid={!!errores.nombre}
                aria-describedby={errores.nombre ? "err-nombre" : undefined}
                autoComplete="name"
              />
              <FieldError id="err-nombre">{errores.nombre}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" required>
                Correo institucional
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@hospital-tauramena.gov.co"
                invalid={!!errores.email}
                aria-describedby={errores.email ? "err-email" : undefined}
                autoComplete="email"
              />
              <FieldError id="err-email">{errores.email}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rol">Rol</Label>
              <div className="relative">
                <select
                  id="rol"
                  value={rol}
                  onChange={(e) => setRol(e.target.value as Rol)}
                  className="h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white px-3.5 pr-9 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  {ROLES.map((r) => (
                    <option key={r.valor} value={r.valor}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  ▾
                </span>
              </div>
              <FormHint>Cada rol ve sólo los módulos que le corresponden.</FormHint>
            </div>

            <Button type="submit" className="w-full" loading={enviando}>
              Entrar al panel <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-[11px] text-slate-400">
            Entorno de demostración · sin validación de credenciales.
          </p>
        </div>
      </main>
    </div>
  );
}
