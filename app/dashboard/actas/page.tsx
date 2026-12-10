"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Download, FileSignature, FileText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Alert } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EstadoActaBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { descargarCsv } from "@/lib/csv";
import { listarActas, listarCuentas } from "@/lib/data/repositorio";
import { generarActaBorrador } from "@/lib/data/escrituras";
import type { Acta } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

export default function Actas() {
  const { data, isLoading, isError, error, refetch } = useDatos<Acta[]>(["actas"], listarActas);
  const cuentas = useDatos(["cuentas"], listarCuentas);
  const queryClient = useQueryClient();
  const sesion = useSesion();
  const puedeGenerar =
    sesion.data?.roles.some((r) =>
      ["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"].includes(r),
    ) ?? false;

  const [generando, setGenerando] = useState(false);
  const [dialogo, setDialogo] = useState(false);
  const [cuentaId, setCuentaId] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const cuentasDisponibles = (cuentas.data ?? []).filter(
    (c) => c.estado !== "RECHAZADA",
  );
  const cuentaSeleccionada = cuentasDisponibles.find((c) => c.id === cuentaId);

  async function generarActa() {
    if (!cuentaId) {
      toast.error("Selecciona la cuenta de cobro que soporta el acta.");
      return;
    }
    setGenerando(true);
    try {
      const acta = await generarActaBorrador({
        cuentaCobroId: cuentaId,
        observaciones,
      });
      await queryClient.invalidateQueries({ queryKey: ["actas"] });
      await queryClient.invalidateQueries({ queryKey: ["kpis"] });
      setDialogo(false);
      setCuentaId("");
      setObservaciones("");
      toast.success(`${acta.numero} generada como borrador. Queda pendiente tu firma.`);
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGenerando(false);
    }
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
            <Button
              variant="secondary"
              onClick={() =>
                descargarCsv(
                  `actas-${new Date().toISOString().slice(0, 10)}`,
                  [
                    "Número",
                    "Contrato",
                    "Contratista",
                    "Tipo",
                    "Ejecución %",
                    "Valor",
                    "Estado",
                    "Fecha",
                  ],
                  (data ?? []).map((a) => [
                    a.numero,
                    a.contrato,
                    a.contratista,
                    a.tipo,
                    Math.round(a.ejecucion),
                    a.valor,
                    a.estado,
                    a.fecha,
                  ]),
                )
              }
            >
              <Download className="h-4 w-4" /> Exportar actas
            </Button>
            {puedeGenerar && (
              <Button onClick={() => setDialogo(true)}>
                <Sparkles className="h-4 w-4" /> Generar acta con IA
              </Button>
            )}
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
            <div className="space-y-1.5">
              <Label htmlFor="cta" required>Cuenta de cobro</Label>
              <Select
                id="cta"
                value={cuentaId}
                onChange={(e) => setCuentaId(e.target.value)}
              >
                <option value="">Selecciona la cuenta que soporta el acta…</option>
                {cuentasDisponibles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numero} — {c.contratista} · {formatMoney(c.valor)} ({c.periodo})
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="obs">Observaciones del supervisor</Label>
              <textarea
                id="obs"
                rows={3}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                placeholder="Incidencias, ajustes o salvedades del periodo…"
              />
            </div>

            {cuentaSeleccionada && (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 sm:grid-cols-2">
                <div>
                  <p className="micro-label">Valor propuesto</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                    {formatMoney(cuentaSeleccionada.valor)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Lo ejecutado en el informe; si faltaba, el valor mensual pactado.
                  </p>
                </div>
                <div>
                  <p className="micro-label">Ejecución del periodo</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                    {formatPercent(cuentaSeleccionada.ejecucion)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Calculado frente al valor mensual del contrato.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="micro-label">El borrador incluirá</p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                <li>· Contrato, contratista, periodo e informe de origen.</li>
                <li>· Valor del periodo y su equivalente en letras.</li>
                <li>· Porcentaje de ejecución económica del periodo.</li>
                <li>· Las observaciones que escribas arriba.</li>
              </ul>
            </div>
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
