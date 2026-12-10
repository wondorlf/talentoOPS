"use client";

import Link from "next/link";
import { useParams, notFound } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarRange,
  CircleDollarSign,
  Clock,
  Download,
  FileStack,
  HelpCircle,
  Link2,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/shared/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EstadoContratoBadge, ModalidadBadge } from "@/components/shared/status-badge";
import { SubirDocumento } from "@/components/documentos/subir-documento";
import { ReemplazarDocumento } from "@/components/documentos/reemplazar-documento";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { obtenerContrato } from "@/lib/data/repositorio";
import { cambiarEstadoContrato } from "@/lib/data/escrituras";
import type { ContratoDetalle, EstadoDocumento } from "@/lib/data/tipos";
import { formatMoney, formatNumber, formatDate, formatBytes } from "@/lib/format";
import { toast } from "sonner";

/**
 * Detalle de contrato, con el expediente de originales cargados.
 *
 * Es el anfitrión de la ingesta: acá se suben las minutas, CDP, RP, pólizas y
 * actas tal como llegan en Word o PDF, y acá se ve lo que el sistema detectó
 * dentro de cada uno.
 *
 * La distinción que esta pantalla tiene que sostener es entre **cargado** y
 * **vinculado**: un documento puede estar guardado y analizado sin que nadie
 * haya confirmado que el número de contrato que trae adentro es éste. Listar
 * diez minutas como si estuvieran resueltas sería mentirle a quien revisa.
 */

const ESTADO_DOC: Record<
  EstadoDocumento,
  { label: string; variante: "success" | "warning" | "danger" | "violet" | "neutral" }
> = {
  VALIDADO: { label: "Validado", variante: "success" },
  PENDIENTE: { label: "Pendiente", variante: "neutral" },
  RECHAZADO: { label: "Rechazado", variante: "danger" },
  VENCIDO: { label: "Vencido", variante: "danger" },
  ILEGIBLE: { label: "Ilegible", variante: "violet" },
  SIN_TEXTO: { label: "Sin capa de texto", variante: "warning" },
};

/** Lo que la cláusula de pago dice, en el mismo orden que el acta lo imprime. */
const BASE_PERIODO: Record<string, string> = {
  CALENDARIO: "Mes calendario",
  CORTE: "Por corte (día 10 al 9)",
  HORAS: "Cumplimiento de horas",
};

export default function DetalleContrato() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useDatos<ContratoDetalle | undefined>(
    ["contrato", params.id],
    () => obtenerContrato(params.id),
  );

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const puedeGestionar =
    sesion.data?.roles.some((r) =>
      ["ADMIN", "GERENCIA", "JURIDICO", "SUPERVISOR"].includes(r),
    ) ?? false;

  async function cambiarEstado(estado: "EN_EJECUCION" | "SUSPENDIDO" | "TERMINADO" | "LIQUIDADO") {
    try {
      await cambiarEstadoContrato(params.id, estado);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contrato", params.id] }),
        queryClient.invalidateQueries({ queryKey: ["contratos"] }),
        queryClient.invalidateQueries({ queryKey: ["kpis"] }),
      ]);
      toast.success(`Contrato marcado como ${estado.toLowerCase().replace(/_/g, " ")}.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function refrescarDocumentos() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["contrato", params.id] }),
      queryClient.invalidateQueries({ queryKey: ["contratos"] }),
    ]);
  }

  async function descargarDocumento(d: ContratoDetalle["documentos"][number]) {
    try {
      const res = await fetch(`/api/documentos/contrato/${d.id}/archivo`);
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => null);
        toast.error(cuerpo?.error ?? "No se pudo descargar el documento.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = d.nombreOriginal;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("No se pudo descargar el documento.");
    }
  }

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
      <Alert
        tipo="danger"
        title="No se pudo cargar el contrato"
        action={
          <button
            onClick={() => refetch()}
            className="mt-2 text-xs font-semibold underline hover:no-underline"
          >
            Reintentar
          </button>
        }
      >
        {mensajeError(error)}
      </Alert>
    );
  }

  if (!data) return notFound();

  const docs = data.documentos;
  const sinConfirmar = docs.filter((d) => d.numeroContrato && !d.vinculoConfirmado).length;
  const sinTexto = docs.filter((d) => d.estado === "SIN_TEXTO").length;
  const ilegitimos = docs.filter((d) => d.estado === "ILEGIBLE").length;
  const sinResolver = sinConfirmar + sinTexto + ilegitimos;

  return (
    <>
      <Link
        href="/dashboard/contratos"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a contratos
      </Link>

      <PageHeader
        eyebrow={`Contrato ${data.numero}`}
        title={data.contratista}
        description={data.objeto}
        actions={
          <>
            {puedeGestionar && data.estado === "BORRADOR" && (
              <Button onClick={() => cambiarEstado("EN_EJECUCION")}>Activar contrato</Button>
            )}
            {puedeGestionar && data.estado === "EN_EJECUCION" && (
              <>
                <Button variant="secondary" onClick={() => cambiarEstado("SUSPENDIDO")}>
                  Suspender
                </Button>
                <Button variant="ghost" onClick={() => cambiarEstado("TERMINADO")}>
                  Terminar
                </Button>
              </>
            )}
            {puedeGestionar && data.estado === "SUSPENDIDO" && (
              <Button onClick={() => cambiarEstado("EN_EJECUCION")}>Reactivar</Button>
            )}
            {puedeGestionar && data.estado === "TERMINADO" && (
              <Button onClick={() => cambiarEstado("LIQUIDADO")}>Liquidar</Button>
            )}
            <Link href={`/dashboard/actas`}>
              <Badge variant="outline">Ver actas</Badge>
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <EstadoContratoBadge estado={data.estado} />
        <ModalidadBadge modalidad={data.modalidad} />
        <Badge variant="neutral">{BASE_PERIODO[data.basePeriodo] ?? data.basePeriodo}</Badge>
      </div>

      {sinResolver > 0 && (
        <Alert tipo="warning" title={`${sinResolver} documento(s) del expediente sin resolver`} className="mb-6">
          {sinConfirmar > 0 && (
            <p>
              {sinConfirmar} con número de contrato detectado pero <strong>sin confirmar</strong> el
              vínculo.
            </p>
          )}
          {sinTexto > 0 && (
            <p>
              {sinTexto} sin capa de texto (probable PDF escaneado): quedaron guardados, pero no se
              pudieron leer.
            </p>
          )}
          {ilegitimos > 0 && <p>{ilegitimos} ilegibles.</p>}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Resumen icono={CircleDollarSign} label="Valor total" valor={formatMoney(data.valorTotal)} />
        <Resumen
          icono={CalendarRange}
          label="Vigencia"
          valor={`${formatDate(data.inicio)} al ${formatDate(data.fin)}`}
        />
        <Resumen
          icono={ShieldCheck}
          label="Ejecución económica"
          valor={`${data.ejecucion} %`}
          detalle={`${formatMoney(data.valorEjecutado)} de ${formatMoney(
            data.valorTotal,
          )} · mensual ${formatMoney(data.valorMensual)}`}
        />
        <Resumen
          icono={UserRound}
          label="Supervisor"
          valor={data.supervisor}
          detalle={data.dependencia || "Sin dependencia registrada"}
        />
      </div>

      {/* Originales */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Expediente">Documentos originales</CardTitle>
            <CardDescription>
              Cada archivo se guarda con su huella SHA-256 y no se modifica. Lo que el sistema
              detectó adentro se muestra para revisión, no se da por bueno.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <FileStack className="h-5 w-5 text-slate-300" aria-hidden="true" />
            <span className="text-sm font-bold tabular-nums text-slate-700">{docs.length}</span>
          </div>
        </CardHeader>

        {docs.length ? (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Documento
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Estado
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Número detectado
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Vínculo
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Confianza
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Subido
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Archivo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {docs.map((d) => {
                    const est = ESTADO_DOC[d.estado] ?? ESTADO_DOC.PENDIENTE;
                    return (
                      <tr key={d.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="block font-medium text-slate-800">{d.tipo}</span>
                          <span className="block text-xs text-slate-400">
                            {d.nombreOriginal} · {formatBytes(d.bytes)}
                            {d.codigo ? ` · ${d.codigo}` : ""}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={est.variante}>{est.label}</Badge>
                          {d.origenTexto === "OCR" && (
                            <span className="mt-1 block text-[11px] uppercase tracking-wide text-slate-400">
                              OCR
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {d.numeroContrato ? (
                            <span className="font-medium text-slate-700">{d.numeroContrato}</span>
                          ) : (
                            <span className="text-xs text-slate-400">No detectado</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {d.vinculoConfirmado ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Confirmado
                            </span>
                          ) : d.numeroContrato ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" /> Sin confirmar
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {d.confianza != null ? (
                            <span
                              className={`font-bold tabular-nums ${
                                d.confianza >= 90
                                  ? "text-emerald-600"
                                  : d.confianza >= 70
                                    ? "text-amber-600"
                                    : "text-red-600"
                              }`}
                            >
                              {Math.round(d.confianza)} %
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-500">
                          {formatDate(d.creadoEn)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              micro
                              onClick={() => descargarDocumento(d)}
                              title="Descargar documento"
                            >
                              <Download className="h-3.5 w-3.5" /> Descargar
                            </Button>
                            {puedeGestionar && (
                              <ReemplazarDocumento
                                destino="contrato"
                                id={params.id}
                                documentoId={d.id}
                                onReemplazado={() => void refrescarDocumentos()}
                              />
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
        ) : (
          <CardContent>
            <p className="text-sm text-slate-500">
              Este contrato todavía no tiene documentos originales cargados. Sube la minuta, el CDP,
              el RP y la póliza para armar el expediente.
            </p>
          </CardContent>
        )}
      </Card>

      {/* Datos contractuales */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Cláusulas">Datos del contrato</CardTitle>
            <CardDescription>
              E.S.E. Hospital Local de Tauramena
              {data.nitContratante ? ` · NIT ${data.nitContratante}` : ""}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Dato label="Valor mensual" valor={formatMoney(data.valorMensual)} />
          <Dato
            label="Anticipo"
            valor={data.valorAnticipo != null ? formatMoney(data.valorAnticipo) : "Sin anticipo"}
          />
          <Dato label="CDP" valor={data.cdp ?? "—"} />
          <Dato label="RP" valor={data.rp ?? "—"} />
          <Dato label="Rubro" valor={data.rubro ?? "—"} />
          <Dato
            label="Horas contratadas"
            valor={
              data.horasContratadas != null
                ? `${formatNumber(data.horasContratadas)} h${data.valorHora != null ? ` · ${formatMoney(data.valorHora)}/h` : ""}`
                : "—"
            }
          />
        </CardContent>
      </Card>

      {/* Ingesta */}
      <div className="mt-6">
        <SubirDocumento destino="contrato" id={params.id} onSubido={() => refetch()} />
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        El análisis de documentos guarda el original antes de leerlo: si la lectura falla, el
        archivo ya está a salvo y no hay que subirlo de nuevo.
      </p>
    </>
  );
}

function Resumen({
  icono: Icono,
  label,
  valor,
  detalle,
}: {
  icono: typeof Clock;
  label: string;
  valor: string;
  detalle?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Icono className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <p className="micro-label">{label}</p>
      </div>
      <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">{valor}</p>
      {detalle && <p className="mt-1 text-xs leading-snug text-slate-400">{detalle}</p>}
    </div>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <p className="micro-label">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-800">{valor}</p>
    </div>
  );
}
