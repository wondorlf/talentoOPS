"use client";

import { useState } from "react";
import Link from "next/link";
import { FileSignature, FileText, Sparkles, Stamp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Alert, Progress } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EstadoActaBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarActas, listarContratos } from "@/lib/data/repositorio";
import type { Acta } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

export default function Actas() {
  const { data, isLoading, isError, error, refetch } = useDatos<Acta[]>(["actas"], listarActas);
  const contratos = useDatos(["contratos"], listarContratos);
  const [generando, setGenerando] = useState(false);
  const [dialogo, setDialogo] = useState(false);

  async function generarActa() {
    setGenerando(true);
    // Simula la llamada al orquestador IA (extracción + redacción del borrador).
    await new Promise((r) => setTimeout(r, 1600));
    setGenerando(false);
    setDialogo(false);
    toast.success("Borrador ACTA-2026-039 generado. Queda pendiente tu revisión.");
  }

  const columnas: Columna<Acta>[] = [
    {
      key: "numero",
      header: "Acta",
      minWidth: 170,
      render: (a) => (
        <div>
          <span className="flex items-center gap-2 font-medium text-slate-800">
            <FileText className="h-4 w-4 text-slate-300" aria-hidden="true" />
            {a.numero}
          </span>
          <span className="block text-xs text-slate-400">Acta {a.tipo.toLowerCase()}</span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 200,
      render: (a) => (
        <div>
          <span className="block font-medium text-slate-700">{a.contratista}</span>
          <span className="block text-xs text-slate-400">{a.contrato}</span>
        </div>
      ),
    },
    { key: "estado", header: "Estado", render: (a) => <EstadoActaBadge estado={a.estado} /> },
    { key: "valor", header: "Valor", align: "right", render: (a) => formatMoney(a.valor) },
    {
      key: "ejecucion",
      header: "% Ejecución",
      align: "right",
      render: (a) => <span className="font-bold text-slate-700">{formatPercent(a.ejecucion)}</span>,
    },
    { key: "fecha", header: "Fecha", align: "right", render: (a) => formatDate(a.fecha) },
    {
      key: "origen",
      header: "Origen",
      align: "right",
      render: (a) =>
        a.borradorIA ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-violet-700">
            <Sparkles className="h-3 w-3" aria-hidden="true" /> IA
          </span>
        ) : (
          <span className="text-xs text-slate-400">Manual</span>
        ),
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (a) => (
        <Button asChild variant="soft" size="sm" micro>
          <Link href={`/dashboard/actas/${a.id}`}>Abrir</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Poscontractual"
        title="Actas"
        description="Actas de supervisión prellenadas con los datos del contrato, la ejecución del período y las validaciones. La IA redacta; el supervisor revisa y firma."
        actions={
          <>
            <Button variant="secondary">
              <Stamp className="h-4 w-4" /> Historial de firmas
            </Button>
            <Button onClick={() => setDialogo(true)}>
              <Sparkles className="h-4 w-4" /> Generar acta con IA
            </Button>
          </>
        }
      />

      <Alert tipo="info" title="Human-in-the-loop" className="mb-6">
        Ninguna acta se firma automáticamente. El borrador generado por IA es{" "}
        <strong>editable y trazable</strong>: cualquier cambio que hagas queda registrado antes de
        firmar.
      </Alert>

      <Card>
        <DataTable
          columnas={columnas}
          filas={data ?? []}
          clave={(a) => a.id}
          cargando={isLoading}
          error={isError ? mensajeError(error) : null}
          onReintentar={() => refetch()}
          vacioIcono={FileSignature}
          vacioTitulo="Sin actas en el período"
          vacioDescripcion="Genera el primer borrador a partir de una cuenta de cobro validada."
          vacioAccion={
            <Button onClick={() => setDialogo(true)}>
              <Sparkles className="h-4 w-4" /> Generar acta con IA
            </Button>
          }
        />
      </Card>

      <Dialog open={dialogo} onOpenChange={setDialogo}>
        <DialogContent
          title="Generar borrador de acta"
          description="La IA arma el documento con los datos reales del contrato y de la ejecución."
          size="lg"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="cto" className="block text-xs font-semibold text-slate-700">
                  Contrato
                </label>
                <select
                  id="cto"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  {(contratos.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.numero} — {c.contratista}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="per" className="block text-xs font-semibold text-slate-700">
                  Período
                </label>
                <select
                  id="per"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                >
                  <option>Octubre 2026</option>
                  <option>Septiembre 2026</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="micro-label">La IA incluirá</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                <li>· Datos del contrato, partes y vigencia.</li>
                <li>· Porcentaje de ejecución del período y soportes recibidos.</li>
                <li>· Observaciones del supervisor y validaciones de jurídico.</li>
                <li>· Sugerencia de texto para los avances y las incidencias.</li>
              </ul>
            </div>

            <Progress value={generando ? 65 : 0} label="Progreso del borrador" />
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogo(false)} disabled={generando}>
              Cancelar
            </Button>
            <Button onClick={generarActa} loading={generando}>
              <Sparkles className="h-4 w-4" /> {generando ? "Redactando…" : "Generar borrador"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
