"use client";

import { useEffect, useState } from "react";
import { Bot, Check, Minus, Palette, Save, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/shared/alert";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label, FormHint } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { ROL_LABEL } from "@/lib/navigation";
import { PERMISOS_MODULO, ROLES_MATRIZ } from "@/lib/permisos";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarUsuarios } from "@/lib/data/repositorio";
import type { UsuarioLista } from "@/lib/data/tipos";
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

const CLAVE_PREFERENCIAS = "talentops.config";
const PREFERENCIAS_DEFECTO = { color: "#2563EB", routerIA: "HIBRIDO", umbral: "85" };

export default function Configuracion() {
  const [color, setColor] = useState(PREFERENCIAS_DEFECTO.color);
  const [routerIA, setRouterIA] = useState(PREFERENCIAS_DEFECTO.routerIA);
  const [umbral, setUmbral] = useState(PREFERENCIAS_DEFECTO.umbral);
  const [matrizAbierto, setMatrizAbierto] = useState(false);
  const usuarios = useDatos<UsuarioLista[]>(["usuarios"], listarUsuarios);

  // Recupera las preferencias de esta estación (marca y router de IA).
  // `localStorage` sólo existe en el navegador, así que no se puede leer
  // durante el render sin romper la hidratación: se sincroniza al montar.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const crudo = localStorage.getItem(CLAVE_PREFERENCIAS);
      if (!crudo) return;
      const guardado = JSON.parse(crudo) as Partial<typeof PREFERENCIAS_DEFECTO>;
      if (typeof guardado.color === "string") setColor(guardado.color);
      if (typeof guardado.routerIA === "string") setRouterIA(guardado.routerIA);
      if (typeof guardado.umbral === "string") setUmbral(guardado.umbral);
    } catch {
      // Si el navegador bloquea el almacenamiento, se usan los valores por defecto.
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Aplica el color de marca en runtime sobre el token `--brand-primary`.
  useEffect(() => {
    document.documentElement.style.setProperty("--brand-primary", color);
  }, [color]);

  function guardarPreferencias() {
    try {
      localStorage.setItem(
        CLAVE_PREFERENCIAS,
        JSON.stringify({ color, routerIA, umbral }),
      );
      toast.success("Preferencias guardadas en este navegador.");
    } catch {
      toast.error("El navegador no permitió guardar las preferencias.");
    }
  }

  function restablecerPreferencias() {
    setColor(PREFERENCIAS_DEFECTO.color);
    setRouterIA(PREFERENCIAS_DEFECTO.routerIA);
    setUmbral(PREFERENCIAS_DEFECTO.umbral);
    try {
      localStorage.removeItem(CLAVE_PREFERENCIAS);
    } catch {
      // Sin almacenamiento, los valores ya volvieron a su estado inicial.
    }
    toast.success("Preferencias restablecidas.");
  }

  const columnas: Columna<UsuarioLista>[] = [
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
    {
      key: "rol",
      header: "Roles",
      render: (u) => (
        <div className="flex flex-wrap gap-1">
          {u.roles.length > 0 ? (
            u.roles.map((r) => (
              <Badge key={r} variant="info">
                {ROL_LABEL[r] ?? r}
              </Badge>
            ))
          ) : (
            <span className="text-xs text-slate-400">Sin rol</span>
          )}
        </div>
      ),
    },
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
          <Button onClick={guardarPreferencias}>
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
              <Button variant="secondary" onClick={restablecerPreferencias}>
                Restablecer
              </Button>
              <Button onClick={guardarPreferencias}>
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
              filas={usuarios.data ?? []}
              clave={(u) => u.id}
              cargando={usuarios.isLoading}
              error={usuarios.isError ? mensajeError(usuarios.error) : null}
              onReintentar={() => usuarios.refetch()}
              vacioTitulo="Sin usuarios"
              vacioAccion={<Button size="sm" disabled title="Alta de usuarios fuera del alcance actual">Invitar usuario</Button>}
            />
          </div>
          <CardFooter className="justify-between">
            <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Sesión de 8 horas
            </span>
            <Button variant="soft" size="sm" micro onClick={() => setMatrizAbierto(true)}>
              Ver matriz
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Dialog open={matrizAbierto} onOpenChange={setMatrizAbierto}>
        <DialogContent
          title="Matriz de permisos"
          description="La misma regla que aplica el middleware: si un módulo no está marcado, la URL redirige al panel con acceso denegado."
          size="xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Módulo
                  </th>
                  {ROLES_MATRIZ.map((r) => (
                    <th
                      key={r}
                      scope="col"
                      className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {ROL_LABEL[r] ?? r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISOS_MODULO.map((p) => (
                  <tr key={p.prefijo} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="block font-medium text-slate-800">{p.modulo}</span>
                      <code className="font-mono text-[11px] text-slate-400">{p.prefijo}</code>
                    </td>
                    {ROLES_MATRIZ.map((r) => {
                      const permitido = p.roles.includes(r);
                      return (
                        <td key={r} className="px-3 py-3 text-center">
                          {permitido ? (
                            <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Permitido" />
                          ) : (
                            <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="Sin acceso" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMatrizAbierto(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
