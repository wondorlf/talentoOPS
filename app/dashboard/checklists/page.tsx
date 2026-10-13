"use client";

import { useState } from "react";
import { ClipboardCheck, Plus, Sparkles, Upload } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { CHECKLISTS, type Checklist, type ItemChecklist } from "@/lib/data/checklists";
import { CONTROL_DOCUMENTO } from "@/lib/data/checklist-oficial";
import { NOMBRE_TIPO, type TipoPersonal } from "@/lib/data/tipos";
import { toast } from "sonner";

export default function Checklists() {
  const [seleccion, setSeleccion] = useState<TipoPersonal>("MEDICO");
  const checklist: Checklist = CHECKLISTS.find((c) => c.tipo === seleccion) ?? CHECKLISTS[0];

  const obligatorios = checklist.items.filter((i) => i.obligatorio).length;
  const conVencimiento = checklist.items.filter((i) => i.requiereVencimiento).length;

  const columnas: Columna<ItemChecklist>[] = [
    {
      key: "referencia",
      header: "N.º",
      className: "w-16",
      render: (i) => (
        <span className="font-mono text-xs font-bold tabular-nums text-slate-400">{i.referencia}</span>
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
        i.obligatorio ? <Badge variant="danger">Obligatorio</Badge> : <Badge variant="neutral">Opcional</Badge>,
    },
    {
      key: "vencimiento",
      header: "Vigencia",
      render: (i) =>
        i.requiereVencimiento ? (
          <Badge variant="warning">{i.vigenciaMeses} meses</Badge>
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
          <Button onClick={() => toast.info("Editor de checklist (demo).")}>
            <Plus className="h-4 w-4" /> Nuevo item
          </Button>
        }
      />

      {/* Selector de perfil */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {CHECKLISTS.map((c) => {
          const activo = c.tipo === seleccion;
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
                <p className={`micro-label ${activo ? "text-blue-600" : ""}`}>{NOMBRE_TIPO[c.tipo]}</p>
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

      <Card>
        <CardHeader>
          <div>
            <CardTitle eyebrow={`Perfil ${NOMBRE_TIPO[seleccion].toLowerCase()}`}>{checklist.nombre}</CardTitle>
            <CardDescription>
              Aplica a todas las modalidades de pago. {obligatorios} obligatorios y {conVencimiento} con
              control de vencimiento.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => toast.info("Plantilla exportada (demo).")}>
              <Upload className="h-3.5 w-3.5" /> Importar
            </Button>
            <Button variant="soft" size="sm" onClick={() => toast.info("Sugerencia IA aplicada (demo).")}>
              <Sparkles className="h-3.5 w-3.5" /> Sugerir con IA
            </Button>
          </div>
        </CardHeader>
        <DataTable
          columnas={columnas}
          filas={checklist.items}
          clave={(i) => `${i.orden}-${i.codigo}`}
          vacioTitulo="Checklist vacío"
          vacioDescripcion="Agrega el primer requisito de este perfil."
        />
      </Card>
    </>
  );
}
