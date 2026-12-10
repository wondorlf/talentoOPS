"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Download,
  FileText,
  Pencil,
  Receipt,
  ScrollText,
  Upload,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert } from "@/components/shared/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { EstadoInformeBadge } from "@/components/shared/status-badge";
import { ReemplazarDocumento } from "@/components/documentos/reemplazar-documento";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { obtenerInforme } from "@/lib/data/repositorio";
import {
  actualizarInforme,
  actualizarSoporteInforme,
  revisarSoporteInforme,
  type EntradaEdicionInforme,
} from "@/lib/data/escrituras";
import type { InformeDetalle, SoporteInforme } from "@/lib/data/tipos";
import { formatBytes, formatDate, formatMoney, formatNumber, formatPercent } from "@/lib/format";
import { toast } from "sonner";

const IA_ESTADO: Record<
  SoporteInforme["iaValidado"],
  { label: string; variant: "success" | "danger" | "neutral" }
> = {
  COHERENTE: { label: "Coherente", variant: "success" },
  INCONSISTENTE: { label: "Inconsistente", variant: "danger" },
  PENDIENTE: { label: "Pendiente", variant: "neutral" },
};

interface FormInforme {
  periodo: string;
  fechaDesde: string;
  fechaHasta: string;
  horasCertificadas: string;
  valorEjecutado: string;
  tipo: "PARCIAL" | "FINAL";
  descripcion: string;
}

/**
 * Expediente de un informe mensual.
 *
 * Reúne los datos escritos y los anexos que soportan la ejecución. Todo se
 * puede corregir: los campos del informe, la descripción o fecha de un anexo
 * y el archivo mismo, sin perder el registro original ni el historial.
 */
export default function DetalleInforme() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useDatos<InformeDetalle | undefined>(
    ["informe", params.id],
    () => obtenerInforme(params.id),
  );

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const puedeGestionar =
    sesion.data?.roles.some((r) =>
      ["ADMIN", "GERENCIA", "SUPERVISOR", "JURIDICO"].includes(r),
    ) ?? false;

  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState<FormInforme | null>(null);

  const [nuevoAnexo, setNuevoAnexo] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [descripcionNueva, setDescripcionNueva] = useState("");
  const [fechaNueva, setFechaNueva] = useState("");

  const [anexoEditando, setAnexoEditando] = useState<SoporteInforme | null>(null);
  const [descripcionEdicion, setDescripcionEdicion] = useState("");
  const [fechaEdicion, setFechaEdicion] = useState("");
  const [guardandoAnexo, setGuardandoAnexo] = useState(false);

  async function refrescar() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["informe", params.id] }),
      queryClient.invalidateQueries({ queryKey: ["informes"] }),
      queryClient.invalidateQueries({ queryKey: ["alertas"] }),
      queryClient.invalidateQueries({ queryKey: ["kpis"] }),
    ]);
  }

  function abrirEdicion() {
    if (!data) return;
    setForm({
      periodo: data.periodoISO,
      fechaDesde: data.fechaDesde ?? "",
      fechaHasta: data.fechaHasta ?? "",
      horasCertificadas: data.horasCertificadas != null ? String(data.horasCertificadas) : "",
      valorEjecutado: data.valor != null ? String(data.valor) : "",
      tipo: data.tipo,
      descripcion: data.descripcion,
    });
    setEditando(true);
  }

  async function guardarDatos() {
    if (!form) return;
    setGuardando(true);
    try {
      const entrada: EntradaEdicionInforme = {
        periodo: form.periodo,
        fechaDesde: form.fechaDesde,
        fechaHasta: form.fechaHasta,
        horasCertificadas: form.horasCertificadas,
        valorEjecutado: form.valorEjecutado,
        tipo: form.tipo,
        descripcion: form.descripcion,
      };
      await actualizarInforme(params.id, entrada);
      await refrescar();
      setEditando(false);
      toast.success("Datos del informe corregidos.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function subirAnexo() {
    if (!archivo) {
      toast.error("Selecciona el archivo del anexo.");
      return;
    }
    setSubiendo(true);
    try {
      const cuerpo = new FormData();
      cuerpo.set("archivo", archivo);
      cuerpo.set("destino", "informe");
      cuerpo.set("id", params.id);
      if (descripcionNueva.trim()) cuerpo.set("descripcion", descripcionNueva.trim());
      if (fechaNueva) cuerpo.set("fechaActividad", fechaNueva);

      const res = await fetch("/api/documentos", { method: "POST", body: cuerpo });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        toast.error(json?.error ?? "No se pudo cargar el anexo.");
        return;
      }
      await refrescar();
      setNuevoAnexo(false);
      setArchivo(null);
      setDescripcionNueva("");
      setFechaNueva("");
      toast.success("Anexo cargado y disponible para revisión.");
    } catch {
      toast.error("No se pudo contactar al servidor.");
    } finally {
      setSubiendo(false);
    }
  }

  function abrirEdicionAnexo(soporte: SoporteInforme) {
    setAnexoEditando(soporte);
    setDescripcionEdicion(soporte.descripcion);
    setFechaEdicion(soporte.fechaActividad ?? "");
  }

  async function guardarAnexo() {
    if (!anexoEditando) return;
    setGuardandoAnexo(true);
    try {
      await actualizarSoporteInforme(anexoEditando.id, {
        descripcion: descripcionEdicion,
        fechaActividad: fechaEdicion,
      });
      await refrescar();
      setAnexoEditando(null);
      toast.success("Datos del anexo corregidos.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardandoAnexo(false);
    }
  }

  async function revisarAnexo(soporte: SoporteInforme, estado: "COHERENTE" | "INCONSISTENTE") {
    try {
      await revisarSoporteInforme(soporte.id, estado);
      await refrescar();
      toast.success(
        estado === "COHERENTE" ? "Anexo marcado como coherente." : "Anexo marcado como inconsistente.",
      );
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function descargar(soporte: SoporteInforme) {
    try {
      const res = await fetch(`/api/documentos/informe/${soporte.id}/archivo`);
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => null);
        toast.error(cuerpo?.error ?? "No se pudo descargar el anexo.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = soporte.nombreArchivo;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("No se pudo descargar el anexo.");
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
        title="No se pudo cargar el informe"
        action={
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Reintentar
          </Button>
        }
      >
        {mensajeError(error)}
      </Alert>
    );
  }

  if (!data) return notFound();

  return (
    <>
      <Link
        href="/dashboard/informes"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a informes
      </Link>

      <PageHeader
        eyebrow="Ejecución"
        title={`${data.numero} · ${data.periodo}`}
        description={`${data.contratista} · contrato ${data.contrato}. Datos y anexos del informe; cualquier corrección queda registrada en auditoría.`}
        actions={
          puedeGestionar ? (
            <>
              <Button variant="secondary" onClick={abrirEdicion}>
                <Pencil className="h-4 w-4" /> Editar datos
              </Button>
              <Button onClick={() => setNuevoAnexo(true)}>
                <Upload className="h-4 w-4" /> Cargar anexo
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <EstadoInformeBadge estado={data.estado} />
        <Badge variant="outline">{data.tipo === "FINAL" ? "Informe final" : "Informe parcial"}</Badge>
        <Badge variant="neutral">{data.soportes} anexo(s)</Badge>
        {data.rp && <Badge variant="outline">RP {data.rp}</Badge>}
        {data.rubro && <Badge variant="outline">{data.rubro}</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Resumen
          icono={Receipt}
          label="Valor ejecutado"
          valor={formatMoney(data.valor)}
          detalle={data.valorPagado != null ? `Pagado: ${formatMoney(data.valorPagado)}` : "Sin pago registrado"}
        />
        <Resumen
          icono={ScrollText}
          label="Ejecución"
          valor={formatPercent(data.ejecucion)}
          detalle="Calculada a partir de las actividades"
        />
        <Resumen
          icono={FileText}
          label="Anexos"
          valor={String(data.soportes)}
          detalle="Soportes cargados al informe"
        />
        <Resumen
          icono={Check}
          label="Recibido"
          valor={formatDate(data.fecha)}
          detalle="Fecha de radicación del informe"
        />
      </div>

      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Datos escritos">Información del informe</CardTitle>
            <CardDescription>
              Periodo certificado, fechas y valores declarados. Se corrigen desde “Editar datos”.
            </CardDescription>
          </div>
          {puedeGestionar && (
            <Button variant="ghost" size="sm" micro onClick={abrirEdicion}>
              <Pencil className="h-3.5 w-3.5" /> Corregir
            </Button>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Dato label="Periodo" valor={data.periodo} />
          <Dato label="Tipo" valor={data.tipo === "FINAL" ? "Final" : "Parcial"} />
          <Dato
            label="Rango certificado"
            valor={
              data.fechaDesde || data.fechaHasta
                ? `${data.fechaDesde ? formatDate(data.fechaDesde) : "—"} → ${
                    data.fechaHasta ? formatDate(data.fechaHasta) : "—"
                  }`
                : "Sin fechas registradas"
            }
          />
          <Dato
            label="Horas certificadas"
            valor={data.horasCertificadas != null ? `${formatNumber(data.horasCertificadas)} h` : "—"}
          />
          <Dato label="Valor ejecutado" valor={formatMoney(data.valor)} />
          <Dato label="Ejecución" valor={formatPercent(data.ejecucion)} />
          <div className="sm:col-span-2 lg:col-span-3">
            <Dato label="Descripción de actividades" valor={data.descripcion || "Sin descripción."} />
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Soportes">Anexos del informe</CardTitle>
            <CardDescription>
              Evidencias de las actividades del periodo. Puedes descargarlas, corregir sus datos o
              reemplazar el archivo sin perder el registro.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="neutral">{data.soportesDetalle.length}</Badge>
            {puedeGestionar && (
              <Button variant="soft" size="sm" onClick={() => setNuevoAnexo(true)}>
                <Upload className="h-3.5 w-3.5" /> Cargar
              </Button>
            )}
          </div>
        </CardHeader>

        {data.soportesDetalle.length ? (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                  <tr>
                    {["Anexo", "Fecha de actividad", "Revisión IA", "Tamaño", ""].map((h, i) => (
                      <th
                        key={h || i}
                        scope="col"
                        className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                          i === 3 || i === 4 ? "text-right" : ""
                        }`}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.soportesDetalle.map((s) => {
                    const ia = IA_ESTADO[s.iaValidado];
                    return (
                      <tr key={s.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                            <span className="font-medium text-slate-800">{s.nombreArchivo}</span>
                          </span>
                          <span className="ml-6 block text-xs text-slate-400">
                            {s.descripcion || "Sin descripción"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {s.fechaActividad ? formatDate(s.fechaActividad) : "Sin fecha"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={ia.variant}>{ia.label}</Badge>
                          {s.confianza != null && s.confianza > 0 && (
                            <span className="mt-1 block text-[11px] text-slate-400">
                              Confianza {formatPercent(s.confianza)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-500">
                          {s.bytes != null ? formatBytes(s.bytes) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              micro
                              onClick={() => descargar(s)}
                              title="Descargar anexo"
                            >
                              <Download className="h-3.5 w-3.5" /> Descargar
                            </Button>
                            {puedeGestionar && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  micro
                                  onClick={() => abrirEdicionAnexo(s)}
                                  title="Corregir descripción y fecha"
                                >
                                  <Pencil className="h-3.5 w-3.5" /> Corregir
                                </Button>
                                <ReemplazarDocumento
                                  destino="informe"
                                  id={data.id}
                                  documentoId={s.id}
                                  onReemplazado={() => void refrescar()}
                                />
                                {s.iaValidado !== "COHERENTE" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    micro
                                    onClick={() => revisarAnexo(s, "COHERENTE")}
                                    title="Marcar como coherente"
                                  >
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  </Button>
                                )}
                                {s.iaValidado !== "INCONSISTENTE" && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    micro
                                    onClick={() => revisarAnexo(s, "INCONSISTENTE")}
                                    title="Marcar como inconsistente"
                                  >
                                    <X className="h-3.5 w-3.5 text-red-500" />
                                  </Button>
                                )}
                              </>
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
              Este informe todavía no tiene anexos. Carga las evidencias del periodo para respaldar
              la ejecución declarada.
            </p>
          </CardContent>
        )}
      </Card>

      {/* Edición de los datos del informe */}
      <Dialog open={editando} onOpenChange={setEditando}>
        <DialogContent
          title="Corregir datos del informe"
          description="Los cambios quedan en auditoría. El estado del informe no cambia."
          size="lg"
        >
          {form && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="e-periodo" required>Periodo</Label>
                <Input
                  id="e-periodo"
                  type="month"
                  value={form.periodo}
                  onChange={(e) => setForm({ ...form, periodo: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-tipo">Tipo</Label>
                <Select
                  id="e-tipo"
                  value={form.tipo}
                  onChange={(e) =>
                    setForm({ ...form, tipo: e.target.value as "PARCIAL" | "FINAL" })
                  }
                >
                  <option value="PARCIAL">Parcial</option>
                  <option value="FINAL">Final</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-desde">Fecha desde</Label>
                <Input
                  id="e-desde"
                  type="date"
                  value={form.fechaDesde}
                  onChange={(e) => setForm({ ...form, fechaDesde: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-hasta">Fecha hasta</Label>
                <Input
                  id="e-hasta"
                  type="date"
                  value={form.fechaHasta}
                  onChange={(e) => setForm({ ...form, fechaHasta: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-horas">Horas certificadas</Label>
                <Input
                  id="e-horas"
                  inputMode="decimal"
                  value={form.horasCertificadas}
                  onChange={(e) => setForm({ ...form, horasCertificadas: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-valor">Valor ejecutado</Label>
                <Input
                  id="e-valor"
                  inputMode="numeric"
                  value={form.valorEjecutado}
                  onChange={(e) => setForm({ ...form, valorEjecutado: e.target.value })}
                />
                <p className="text-xs text-slate-400">
                  Ejecución actual: {formatPercent(data.ejecucion)}. El porcentaje se recalcula al
                  guardar, con el valor mensual del contrato.
                </p>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="e-desc">Descripción de actividades</Label>
                <Textarea
                  id="e-desc"
                  rows={3}
                  value={form.descripcion}
                  onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setEditando(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button onClick={guardarDatos} loading={guardando}>
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Carga de un anexo nuevo */}
      <Dialog open={nuevoAnexo} onOpenChange={setNuevoAnexo}>
        <DialogContent
          title="Cargar anexo"
          description="PDF, Word o imagen. El original se guarda con su huella y sólo se sirve con sesión."
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="a-archivo" required>Archivo</Label>
              <Input
                id="a-archivo"
                type="file"
                accept=".pdf,.docx,.xlsx,.rtf,.doc,.jpg,.jpeg,.png,.tif,.tiff"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-slate-400">Máximo 25 MB.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-desc">Descripción</Label>
              <Input
                id="a-desc"
                value={descripcionNueva}
                onChange={(e) => setDescripcionNueva(e.target.value)}
                placeholder="Ej.: planilla de actividades de septiembre"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-fecha">Fecha de la actividad</Label>
              <Input
                id="a-fecha"
                type="date"
                value={fechaNueva}
                onChange={(e) => setFechaNueva(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setNuevoAnexo(false)} disabled={subiendo}>
              Cancelar
            </Button>
            <Button onClick={subirAnexo} loading={subiendo} disabled={!archivo}>
              Cargar anexo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Corrección de los datos de un anexo */}
      <Dialog open={Boolean(anexoEditando)} onOpenChange={(v) => !v && setAnexoEditando(null)}>
        <DialogContent
          title="Corregir anexo"
          description="Cambia la descripción o la fecha. Para corregir el archivo usa “Reemplazar”."
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ae-desc">Descripción</Label>
              <Input
                id="ae-desc"
                value={descripcionEdicion}
                onChange={(e) => setDescripcionEdicion(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ae-fecha">Fecha de la actividad</Label>
              <Input
                id="ae-fecha"
                type="date"
                value={fechaEdicion}
                onChange={(e) => setFechaEdicion(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setAnexoEditando(null)} disabled={guardandoAnexo}>
              Cancelar
            </Button>
            <Button onClick={guardarAnexo} loading={guardandoAnexo}>
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Dato({ label, valor }: { label: string; valor: string }) {
  return (
    <div>
      <dt className="micro-label">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-800">{valor}</dd>
    </div>
  );
}

function Resumen({
  icono: Icono,
  label,
  valor,
  detalle,
}: {
  icono: typeof FileText;
  label: string;
  valor: string;
  detalle: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Icono className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <p className="micro-label">{label}</p>
      </div>
      <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-slate-900">{valor}</p>
      <p className="mt-1 text-xs leading-snug text-slate-400">{detalle}</p>
    </div>
  );
}
