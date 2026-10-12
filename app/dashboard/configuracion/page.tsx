"use client";

import { useEffect, useState } from "react";
import { Bot, Palette, Save, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/shared/alert";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label, FormHint } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { ROL_LABEL } from "@/lib/navigation";
import type { Rol } from "@/lib/data/tipos";
import { toast } from "sonner";

const COLORES_MARCA = [
  { valor: "#2563EB", nombre: "Azul EGAN (por defecto)" },
  { valor: "#0F766E", nombre: "Verde teal institucional" },
  { valor: "#7C3AED", nombre: "Violeta" },
  { valor: "#B91C1C", nombre: "Rojo corporativo" },
  { valor: "#0369A1", nombre: "Azul cielo profundo" },
];

const IA_OPCIONES = [
  { valor: "LOCAL", label: "Sólo local (Ollama) — documentos sensibles" },
  { valor: "NUBE", label: "Sólo nube (Gemini) — mayor calidad" },
  { valor: "HIBRIDO", label: "Híbrido (recomendado) — router por sensibilidad" },
];

const USUARIOS: { nombre: string; rol: Rol; email: string; activo: boolean }[] = [
  { nombre: "Felipe Gómez Ríos", rol: "SUPERVISOR", email: "f.gomez@hospital-tauramena.gov.co", activo: true },
  { nombre: "Sandra Riaño Casas", rol: "TALENTO_HUMANO", email: "s.riano@hospital-tauramena.gov.co", activo: true },
  { nombre: "Jorge Anaya Pérez", rol: "JURIDICO", email: "j.anaya@hospital-tauramena.gov.co", activo: true },
  { nombre: "Marcela Torres Díaz", rol: "ADMIN", email: "m.torres@hospital-tauramena.gov.co", activo: true },
  { nombre: "Paula Rentería Gómez", rol: "GERENCIA", email: "p.renteria@hospital-tauramena.gov.co", activo: false },
];

export default function Configuracion() {
  const [color, setColor] = useState("#2563EB");
  const [routerIA, setRouterIA] = useState("HIBRIDO");
  const [umbral, setUmbral] = useState("85");

  // Aplica el color de marca en runtime sobre el token `--brand-primary`.
  useEffect(() => {
    document.documentElement.style.setProperty("--brand-primary", color);
  }, [color]);

  const columnas: Columna<(typeof USUARIOS)[number]>[] = [
    {
      key: "nombre",
      header: "Usuario",
      render: (u) => (
        <div>
          <span className="block font-medium text-slate-800">{u.nombre}</span>
          <span className="block text-xs text-slate-400">{u.email}</span>
        </div>
      ),
    },
    { key: "rol", header: "Rol", render: (u) => <Badge variant="info">{ROL_LABEL[u.rol]}</Badge> },
    {
      key: "activo",
      header: "Estado",
      render: (u) =>
        u.activo ? <Badge variant="success">Activo</Badge> : <Badge variant="neutral">Inactivo</Badge>,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Control"
        title="Configuración"
        description="Parámetros generales del sistema, marca, router de IA y administración de usuarios y roles."
        actions={
          <Button onClick={() => toast.success("Configuración guardada.")}>
            <Save className="h-4 w-4" /> Guardar cambios
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Marca */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle eyebrow="Apariencia">Color de marca</CardTitle>
                <CardDescription>
                  Se aplica al logotipo y a los componentes con token <code className="font-mono text-[11px]">--brand-primary</code>.
                </CardDescription>
              </div>
              <Palette className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                {COLORES_MARCA.map((c) => (
                  <button
                    key={c.valor}
                    type="button"
                    onClick={() => setColor(c.valor)}
                    aria-pressed={color === c.valor}
                    aria-label={c.nombre}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      color === c.valor
                        ? "border-blue-300 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full"
                      style={{ backgroundColor: c.valor }}
                      aria-hidden="true"
                    />
                    {c.nombre}
                  </button>
                ))}
              </div>
              <div className="mt-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-base font-black text-white shadow-sm"
                  style={{ backgroundColor: color }}
                  aria-hidden="true"
                >
                  TO
                </span>
                <div>
                  <p className="text-sm font-extrabold tracking-tight text-slate-900">
                    Talento<span style={{ color: color }}>OPS</span>
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                    Vista previa en vivo
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* IA */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle eyebrow="Orquestador">Router de IA</CardTitle>
                <CardDescription>
                  Decide si cada documento se procesa localmente o en la nube según sensibilidad y volumen.
                </CardDescription>
              </div>
              <Bot className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="router">Estrategia</Label>
                <Select id="router" value={routerIA} onChange={(e) => setRouterIA(e.target.value)}>
                  {IA_OPCIONES.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.label}
                    </option>
                  ))}
                </Select>
                <FormHint>
                  Los datos personales sensibles se procesan localmente; se seudonimiza antes de
                  cualquier envío a la nube (Ley 1581 de 2012).
                </FormHint>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="umbral">Umbral mínimo de confianza para aceptar la clasificación (%)</Label>
                <Input
                  id="umbral"
                  type="number"
                  min={50}
                  max={100}
                  value={umbral}
                  onChange={(e) => setUmbral(e.target.value)}
                  className="sm:w-40"
                />
                <FormHint>Por debajo de este valor el documento pasa a revisión manual.</FormHint>
              </div>

              <Alert tipo="info" title="Human-in-the-loop siempre activo">
                La IA nunca firma, aprueba ni paga. Toda salida es editable y queda registrada en la
                auditoría con el usuario que la validó.
              </Alert>
            </CardContent>
            <CardFooter>
              <Button variant="secondary">Restablecer</Button>
              <Button onClick={() => toast.success("Parámetros de IA actualizados.")}>
                <Save className="h-4 w-4" /> Guardar
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Usuarios */}
        <Card className="h-fit">
          <CardHeader>
            <div>
              <CardTitle eyebrow="Seguridad">Usuarios y roles</CardTitle>
              <CardDescription>Control de acceso por roles (RBAC).</CardDescription>
            </div>
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </CardHeader>
          <div className="p-4">
            <DataTable
              columnas={columnas}
              filas={USUARIOS}
              clave={(u) => u.email}
              vacioTitulo="Sin usuarios"
              vacioAccion={<Button size="sm">Invitar usuario</Button>}
            />
          </div>
          <CardFooter className="justify-between">
            <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Sesión de 8 horas
            </span>
            <Button variant="soft" size="sm" micro onClick={() => toast.info("Matriz de permisos (demo).")}>
              Ver matriz
            </Button>
          </CardFooter>
        </Card>
      </div>
    </>
  );
}
