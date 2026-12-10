"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, FieldError } from "@/components/ui/label";
import { Alert } from "@/components/shared/alert";
import { Logo } from "@/components/layout/logo";

export default function PaginaLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errores, setErrores] = useState<{ email?: string; password?: string }>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrores({});
    setErrorServidor(null);

    const nuevos: { email?: string; password?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nuevos.email = "Correo inválido.";
    if (password.length < 1) nuevos.password = "Ingresa tu contraseña.";
    if (Object.keys(nuevos).length > 0) {
      setErrores(nuevos);
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/sesion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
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
              <Label htmlFor="email" required>
                Correo institucional
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@tauramena.gov.co"
                invalid={!!errores.email}
                aria-describedby={errores.email ? "err-email" : undefined}
                autoComplete="username"
                autoFocus
              />
              <FieldError id="err-email">{errores.email}</FieldError>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password" required>
                Contraseña
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                invalid={!!errores.password}
                aria-describedby={errores.password ? "err-password" : undefined}
                autoComplete="current-password"
              />
              <FieldError id="err-password">{errores.password}</FieldError>
            </div>

            <Button type="submit" className="w-full" loading={enviando}>
              Entrar al panel <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Acceso de demostración
            </p>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-mono text-slate-700">admin@tauramena.gov.co</span> ·{" "}
              <span className="font-mono text-slate-700">Tauramena.2026</span>
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              También: supervisor@tauramena.gov.co y talentohumano@tauramena.gov.co (misma clave).
            </p>
          </div>

          <p className="mt-6 text-center text-[11px] text-slate-400">
            Sesión firmada · 8 horas · Argon2id
          </p>
        </div>
      </main>
    </div>
  );
}
