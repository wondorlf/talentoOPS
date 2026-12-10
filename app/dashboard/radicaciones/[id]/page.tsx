"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, notFound } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  CircleX,
  Clock,
  FileText,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, Progress } from "@/components/shared/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, Semaforo } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EstadoRadicacionBadge, TipoPersonalBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { obtenerRadicacion } from "@/lib/data/repositorio";
import {
  cambiarEstadoRadicacion,
  revisarDocumentoRadicacion,
} from "@/lib/data/escrituras";
import type { DocumentoCheck, Radicacion } from "@/lib/data/tipos";
import { formatDate, formatPercent, semaforoDeFecha, daysUntil } from "@/lib/format";
import { toast } from "sonner";

const ESTADO_DOC: Record<
  DocumentoCheck["estado"],
  { label: string; variant: "success" | "warning" | "danger" | "violet" | "neutral" }
> = {
  VALIDADO: { label: "Validado", variant: "success" },
  PENDIENTE: { label: "Pendiente", variant: "neutral" },
  RECHAZADO: { label: "Rechazado", variant: "danger" },
  VENCIDO: { label: "Vencido", variant: "danger" },
  ILEGIBLE: { label: "Ilegible", variant: "violet" },
  // No aparece en un checklist de radicación, pero el tipo lo admite y el
  // mapa es exhaustivo a propósito: si algún día aparece, hay que decidirlo.
  SIN_TEXTO: { label: "Sin texto", variant: "warning" },
};

export default function ExpedienteRadicacion() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useDatos<Radicacion | undefined>(
    ["radicacion", params.id],
    () => obtenerRadicacion(params.id),
  );

  const [dialogo, setDialogo] = useState<"aprobar" | "devolver" | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const queryClient = useQueryClient();

  const refrescar = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["radicacion", params.id] }),
      queryClient.invalidateQueries({ queryKey: ["radicaciones"] }),
      queryClient.invalidateQueries({ queryKey: ["contratistas"] }),
      queryClient.invalidateQueries({ queryKey: ["kpis"] }),
    ]);
    await refetch();
  };

  if (isLoading) {
    return (
      <>
        <Skeleton className="mb-2 h-3 w-40" />
        <Skeleton className="mb-6 h-7 w-80" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="mt-6 h-72 rounded-xl" />
      </>
    );
  }

  if (isError) {
    return (
      <Alert tipo="danger" title="No se pudo cargar el expediente" action={
        <Button variant="secondary" size="sm" onClick={() => refetch()}>
          Reintentar
        </Button>
      }>
        {mensajeError(error)}
      </Alert>
    );
  }

  if (!data) return notFound();

  const documentos = data.documentos;
  const validados = documentos.filter((d) => d.estado === "VALIDADO").length;
  const faltantes = documentos.filter(
    (d) => d.requerido && (d.estado === "PENDIENTE" || d.estado === "ILEGIBLE"),
  ).length;
  const vencidos = documentos.filter(
    (d) => d.estado === "VENCIDO" || semaforoDeFecha(d.vencimiento) === "VENCIDO",
  ).length;
  const completitud = Math.round((validados / documentos.length) * 100);
  const confianzaPromedio = Math.round(
    documentos.reduce((s, d) => s + (d.confianza ?? 0), 0) /
      Math.max(1, documentos.filter((d) => d.confianza).length),
  );

  async function confirmar(accion: "aprobar" | "devolver") {
    setProcesando(true);
    try {
      await cambiarEstadoRadicacion(
        data!.id,
        accion === "aprobar" ? "APROBADA" : "DEVUELTA",
        accion === "devolver" ? observaciones : undefined,
      );
      await refrescar();
      setDialogo(null);
      setObservaciones("");
      toast.success(
        accion === "aprobar"
          ? `${data!.radicado} aprobada. El contratista quedó habilitado para contratar.`
          : `${data!.radicado} devuelta con observaciones.`,
      );
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setProcesando(false);
    }
  }

  async function revisar(doc: DocumentoCheck, estado: "VALIDADO" | "RECHAZADO" | "PENDIENTE") {
    try {
      await revisarDocumentoRadicacion(doc.id, estado);
      await refrescar();
      toast.success(
        estado === "VALIDADO"
          ? `«${doc.nombre}» validado.`
          : estado === "RECHAZADO"
            ? `«${doc.nombre}» marcado como ilegible.`
            : `«${doc.nombre}» devuelto a pendiente.`,
      );
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  const cerrada = data.estado === "APROBADA";

  return (
    <>
      <Link
        href="/dashboard/radicaciones"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a radicaciones
      </Link>

      <PageHeader
        eyebrow={`Radicado ${data.radicado}`}
        title={`${data.contratista}`}
        description={`Checklist diferenciado para personal ${data.tipoPersonal.toLowerCase()} · radicada el ${formatDate(data.fecha)}.`}
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setDialogo("devolver")}
              disabled={cerrada}
            >
              <CircleX className="h-4 w-4" /> Devolver
            </Button>
            <Button
              onClick={() => setDialogo("aprobar")}
              disabled={faltantes > 0 || cerrada}
            >
              <CheckCircle2 className="h-4 w-4" /> Aprobar carpeta
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <EstadoRadicacionBadge estado={data.estado} />
        <TipoPersonalBadge tipo={data.tipoPersonal} />
        <Badge variant="neutral">Checklist {data.tipoPersonal === "MEDICO" ? "médico" : data.tipoPersonal === "ASISTENCIAL" ? "asistencial" : "administrativo"}</Badge>
      </div>

      {faltantes > 0 && (
        <Alert tipo="warning" title={`${faltantes} documento(s) requerido(s) sin validar`} className="mb-6">
          La carpeta no puede aprobarse hasta completar los requisitos obligatorios. Puedes devolverla
          al contratista indicando qué falta.
        </Alert>
      )}

      {/* Resumen IA */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Resumen label="Documentos detectados" valor={String(data.documentosDetectados)} detalle="por OCR + clasificación" />
        <Resumen label="Confianza IA" valor={formatPercent(confianzaPromedio)} detalle="promedio del expediente" destacado />
        <Resumen label="Requisitos faltantes" valor={String(faltantes)} detalle="obligatorios sin validar" tono={faltantes > 0 ? "rojo" : "verde"} />
        <Resumen label="Vencidos" valor={String(vencidos)} detalle="documentos caducados" tono={vencidos > 0 ? "ambar" : "verde"} />
      </div>

      {/* Checklist */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Human-in-the-loop">Checklist de requisitos</CardTitle>
            <CardDescription>
              Clasificación sugerida por IA. El funcionario valida, corrige o rechaza cada documento.
            </CardDescription>
          </div>
          <div className="w-full max-w-xs">
            <Progress value={completitud} label="Completitud de la carpeta" />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                <tr>
                  <th scope="col" className="w-10 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">#</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Documento</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Estado</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Vencimiento</th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Confianza IA</th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documentos.map((doc) => {
                  const estado = ESTADO_DOC[doc.estado];
                  const dias = daysUntil(doc.vencimiento);
                  const colorSemaforo =
                    doc.estado === "VENCIDO" || (dias !== null && dias < 0)
                      ? "rojo"
                      : dias !== null && dias <= 7
                        ? "naranja"
                        : dias !== null && dias <= 30
                          ? "ambar"
                          : doc.vencimiento
                            ? "verde"
                            : "gris";
                  return (
                    <tr key={doc.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3 text-xs font-bold text-slate-400">{doc.orden}</td>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                          <span className="text-sm font-medium text-slate-800">{doc.nombre}</span>
                        </span>
                        {doc.requerido ? (
                          <span className="ml-6 block text-[11px] uppercase tracking-wide text-red-500">
                            Obligatorio
                          </span>
                        ) : (
                          <span className="ml-6 block text-[11px] uppercase tracking-wide text-slate-400">
                            Opcional
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={estado.variant}>{estado.label}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {doc.vencimiento ? (
                          <Semaforo color={colorSemaforo as "rojo" | "naranja" | "ambar" | "verde" | "gris"}>
                            <span className="text-xs text-slate-600">{formatDate(doc.vencimiento)}</span>
                          </Semaforo>
                        ) : (
                          <span className="text-xs text-slate-400">Sin vencimiento</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {doc.confianza ? (
                          <span
                            className={`font-bold tabular-nums ${
                              doc.confianza >= 90
                                ? "text-emerald-600"
                                : doc.confianza >= 70
                                  ? "text-amber-600"
                                  : "text-red-600"
                            }`}
                          >
                            {formatPercent(doc.confianza)}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2">
                          {doc.estado !== "VALIDADO" ? (
                            <>
                              <Button
                                variant="soft"
                                size="sm"
                                micro
                                onClick={() => revisar(doc, "VALIDADO")}
                                disabled={cerrada}
                              >
                                Validar
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                micro
                                onClick={() => revisar(doc, "RECHAZADO")}
                                disabled={cerrada}
                              >
                                Rechazar
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              micro
                              onClick={() => revisar(doc, "PENDIENTE")}
                              disabled={cerrada}
                            >
                              Quitar validación
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Toda validación queda registrada en la auditoría del expediente (usuario, fecha, valor anterior y nuevo).
      </p>

      {/* Confirmaciones */}
      <Dialog open={dialogo === "aprobar"} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent
          title="Aprobar la carpeta precontractual"
          description={`${data.contratista} · ${data.radicado}`}
        >
          <p className="text-sm text-slate-600">
            Al aprobar, el contratista queda habilitado para firmar el contrato y el expediente pasa
            a estado <strong>APROBADO</strong>. Se registra tu usuario y la fecha en la auditoría.
          </p>
          {faltantes > 0 && (
            <Alert tipo="warning" title="Hay requisitos faltantes">
              Aun así puedes aprobar, pero quedará una excepción documentada.
            </Alert>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogo(null)} disabled={procesando}>
              Cancelar
            </Button>
            <Button onClick={() => confirmar("aprobar")} loading={procesando}>
              <CheckCircle2 className="h-4 w-4" /> Confirmar aprobación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogo === "devolver"} onOpenChange={(o) => !o && setDialogo(null)}>
        <DialogContent
          title="Devolver carpeta al contratista"
          description={`${data.contratista} · ${data.radicado}`}
        >
          <div className="space-y-1.5">
            <label htmlFor="obs" className="block text-xs font-semibold text-slate-700">
              Observaciones (obligatorias)
            </label>
            <textarea
              id="obs"
              rows={4}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Ej. Falta certificado ARL vigente y el título está ilegible."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
            <p className="text-xs text-slate-400">
              El contratista recibirá estas observaciones por correo y en su portal.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogo(null)} disabled={procesando}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => confirmar("devolver")} loading={procesando}>
              Devolver con observaciones
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </>
  );
}

function Resumen({
  label,
  valor,
  detalle,
  tono,
  destacado,
}: {
  label: string;
  valor: string;
  detalle: string;
  tono?: "rojo" | "ambar" | "verde";
  destacado?: boolean;
}) {
  const color =
    tono === "rojo"
      ? "text-red-600"
      : tono === "ambar"
        ? "text-amber-600"
        : tono === "verde"
          ? "text-emerald-600"
          : "text-slate-900";
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="micro-label">{label}</p>
      <p className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${destacado ? "text-blue-600" : color}`}>
        {valor}
      </p>
      <p className="mt-1 text-xs text-slate-400">{detalle}</p>
    </div>
  );
}
