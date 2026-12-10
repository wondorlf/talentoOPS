"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/shared/alert";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { listarChecklists } from "@/lib/data/repositorio";
import { crearChecklistItem } from "@/lib/data/escrituras";
import type { ChecklistPersonal, ItemChecklistDb, TipoPersonal } from "@/lib/data/tipos";
import { CONTROL_DOCUMENTO } from "@/lib/data/checklist-oficial";
import { toast } from "sonner";

const SECCIONES = [
  { valor: "REQUISITOS_MINIMOS", label: "Requisitos mínimos" },
  { valor: "DOCUMENTOS_CONTRACTUALES", label: "Documentos contractuales" },
  { valor: "POR_ADICION", label: "Por adición en valor/tiempo" },
] as const;

const FORM_VACIO = {
  referencia: "",
  nombre: "",
  codigo: "",
  seccion: "REQUISITOS_MINIMOS" as (typeof SECCIONES)[number]["valor"],
  obligatorio: true,
  requiereVencimiento: false,
  vigenciaMeses: "",
  aplicaA: "",
  resultadoEsperado: "",
};

export default function Checklists() {
  const { data, isLoading, isError, error, refetch } = useDatos<ChecklistPersonal[]>(
    ["checklists"],
    listarChecklists,
  );
  const [seleccion, setSeleccion] = useState<TipoPersonal>("MEDICO");
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState(FORM_VACIO);
  const queryClient = useQueryClient();
  const sesion = useSesion();
  const puedeEditar =
    sesion.data?.roles.some((r) => r === "ADMIN" || r === "TALENTO_HUMANO") ?? false;

  const checklist = useMemo(
    () => data?.find((c) => c.tipo === seleccion) ?? data?.[0],
    [data, seleccion],
  );

  const obligatorios = checklist?.items.filter((i) => i.obligatorio).length ?? 0;
  const conVencimiento = checklist?.items.filter((i) => i.requiereVencimiento).length ?? 0;

  async function guardarItem() {
    if (!checklist) return;
    setGuardando(true);
    try {
      await crearChecklistItem({ ...form, tipoPersonal: checklist.tipo });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["checklists"] }),
        queryClient.invalidateQueries({ queryKey: ["radicaciones"] }),
      ]);
      setNuevoAbierto(false);
      setForm(FORM_VACIO);
      toast.success("Requisito agregado. Las próximas radicaciones de este perfil lo incluirán.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  const columnas: Columna<ItemChecklistDb>[] = [
    {
      key: "referencia",
      header: "N.º",
      className: "w-16",
      render: (i) => (
        <span className="font-mono text-xs font-bold tabular-nums text-slate-400">
          {i.referencia ?? i.orden}
        </span>
      ),
    },
    {
      key: "nombre",
      header: "Requisito del formato",
      render: (i) => (
        <span className="font-medium text-slate-800">
          {i.nombre}
          {i.aplicaA && (
            <span className="mt-0.5 block text-xs font-normal text-slate-400">{i.aplicaA}</span>
          )}
          {i.resultadoEsperado && (
            <span className="mt-0.5 block text-xs font-normal italic text-slate-400">
              Se comprueba: {i.resultadoEsperado}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "codigo",
      header: "Clasificador IA",
      render: (i) => (
        <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
          {i.codigo}
        </code>
      ),
    },
    {
      key: "obligatorio",
      header: "Requerido",
      render: (i) =>
        i.obligatorio ? (
          <Badge variant="danger">Obligatorio</Badge>
        ) : (
          <Badge variant="neutral">Opcional</Badge>
        ),
    },
    {
      key: "vencimiento",
      header: "Vigencia",
      render: (i) =>
        i.requiereVencimiento ? (
          <Badge variant="warning">{i.vigenciaMeses ? `${i.vigenciaMeses} meses` : "Controla"}</Badge>
        ) : (
          <span className="text-xs text-slate-400">No vence</span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={`${CONTROL_DOCUMENTO.codigo} v${CONTROL_DOCUMENTO.version}`}
        title="Checklists por tipo de personal"
        description={`Lista de chequeo oficial de requisitos mínimos de contratación, ${CONTROL_DOCUMENTO.refrenda}. La IA clasifica cada documento contra el código correspondiente y reporta faltantes o vencidos.`}
        actions={
          puedeEditar ? (
            <Button onClick={() => setNuevoAbierto(true)} disabled={!checklist}>
              <Plus className="h-4 w-4" /> Nuevo item
            </Button>
          ) : undefined
        }
      />

      {isError && (
        <Alert tipo="danger" title="No se pudieron cargar los checklists" className="mb-6">
          <div className="flex items-center justify-between gap-3">
            <span>{mensajeError(error)}</span>
            <Button variant="secondary" size="sm" onClick={() => refetch()}>
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {/* Selector de perfil */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(data ?? []).map((c) => {
          const activo = c.tipo === checklist?.tipo;
          return (
            <button
              key={c.tipo}
              type="button"
              onClick={() => setSeleccion(c.tipo)}
              aria-pressed={activo}
              className={`rounded-2xl border p-5 text-left transition-all ${
                activo
                  ? "border-blue-300 bg-blue-50 shadow-sm"
                  : "border-slate-200 bg-white shadow-sm hover:border-slate-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={`micro-label ${activo ? "text-blue-600" : ""}`}>{c.tipoNombre}</p>
                <ClipboardCheck
                  className={`h-4 w-4 shrink-0 ${activo ? "text-blue-600" : "text-slate-300"}`}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">{c.items.length}</p>
              <p className="text-xs text-slate-400">
                requisitos · {c.items.filter((i) => i.obligatorio).length} obligatorios
              </p>
            </button>
          );
        })}
      </div>

      {checklist && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow={`Perfil ${checklist.tipoNombre.toLowerCase()}`}>
                {checklist.nombre}
              </CardTitle>
              <CardDescription>
                Versión {checklist.version}. Aplica a todas las modalidades de pago. {obligatorios}{" "}
                obligatorios y {conVencimiento} con control de vencimiento.
              </CardDescription>
            </div>
          </CardHeader>
          <DataTable
            columnas={columnas}
            filas={checklist.items}
            clave={(i) => i.id}
            cargando={isLoading}
            vacioTitulo="Checklist vacío"
            vacioDescripcion="Agrega el primer requisito de este perfil."
            vacioAccion={
              puedeEditar ? (
                <Button onClick={() => setNuevoAbierto(true)}>
                  <Plus className="h-4 w-4" /> Nuevo item
                </Button>
              ) : undefined
            }
          />
        </Card>
      )}

      <Dialog open={nuevoAbierto} onOpenChange={setNuevoAbierto}>
        <DialogContent
          title="Nuevo requisito"
          description={
            checklist
              ? `Se agrega al checklist ${checklist.nombre} y lo verán las próximas radicaciones.`
              : undefined
          }
          size="lg"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="n-nombre" required>
                Nombre del requisito
              </Label>
              <Input
                id="n-nombre"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Certificado de afiliación a salud"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="n-codigo" required>
                Clasificador del documento
              </Label>
              <Input
                id="n-codigo"
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                placeholder="Ej. AFILIACION_SALUD"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="n-referencia">Número en el formato</Label>
              <Input
                id="n-referencia"
                value={form.referencia}
                onChange={(e) => setForm({ ...form, referencia: e.target.value })}
                placeholder="Ej. 16.3.b"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="n-seccion">Sección</Label>
              <Select
                id="n-seccion"
                value={form.seccion}
                onChange={(e) =>
                  setForm({ ...form, seccion: e.target.value as (typeof SECCIONES)[number]["valor"] })
                }
              >
                {SECCIONES.map((s) => (
                  <option key={s.valor} value={s.valor}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="n-vigencia">Vigencia (meses)</Label>
              <Input
                id="n-vigencia"
                type="number"
                min={1}
                value={form.vigenciaMeses}
                onChange={(e) => setForm({ ...form, vigenciaMeses: e.target.value })}
                placeholder="Vacío si no vence"
                disabled={!form.requiereVencimiento}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="n-aplica">Aplica a</Label>
              <Input
                id="n-aplica"
                value={form.aplicaA}
                onChange={(e) => setForm({ ...form, aplicaA: e.target.value })}
                placeholder="Ej. Todo el personal asistencial"
                autoComplete="off"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="n-resultado">Qué se comprueba (ítems de proceso)</Label>
              <Input
                id="n-resultado"
                value={form.resultadoEsperado}
                onChange={(e) => setForm({ ...form, resultadoEsperado: e.target.value })}
                placeholder="Ej. Que la convocatoria esté publicada en el SECOP"
                autoComplete="off"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.obligatorio}
                onChange={(e) => setForm({ ...form, obligatorio: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Obligatorio
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.requiereVencimiento}
                onChange={(e) => setForm({ ...form, requiereVencimiento: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Controla vencimiento
            </label>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNuevoAbierto(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button
              onClick={guardarItem}
              loading={guardando}
              disabled={!form.nombre.trim() || !form.codigo.trim()}
            >
              <Plus className="h-4 w-4" /> Agregar requisito
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
