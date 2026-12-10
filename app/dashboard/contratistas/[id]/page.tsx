"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  Download,
  FileSignature,
  FileText,
  FolderOpen,
  IdCard,
  Mail,
  Pencil,
  Phone,
  Receipt,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, Progress } from "@/components/shared/alert";
import { ReemplazarDocumento } from "@/components/documentos/reemplazar-documento";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import {
  EstadoActaBadge,
  EstadoCobroBadge,
  EstadoContratistaBadge,
  EstadoContratoBadge,
  EstadoInformeBadge,
  EstadoRadicacionBadge,
  ModalidadBadge,
  TipoPersonalBadge,
} from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { listarTiposPersonal, obtenerExpedienteContratista } from "@/lib/data/repositorio";
import {
  actualizarContratista,
  cambiarEstadoContratista,
  revisarDocumentoContratista,
  type EntradaContratista,
} from "@/lib/data/escrituras";
import type { DocumentoExpediente, EstadoDocumento } from "@/lib/data/tipos";
import { NOMBRE_TIPO } from "@/lib/data/tipos";
import { daysUntil, formatDate, formatMoney, formatPercent } from "@/lib/format";
import { toast } from "sonner";

/**
 * Expediente único del contratista.
 *
 * Es la pantalla que responde "¿quién es esta persona?" antes de cualquier
 * trámite: su hoja de vida y documentos, los contratos que ha firmado, lo que
 * ha ejecutado (informes), lo que ha cobrado y las actas que lo certifican.
 * Sin esto, revisar un contratista obligaba a cruzar cinco módulos a mano.
 */

const ESTADO_DOC: Record<
  EstadoDocumento,
  { label: string; variant: "success" | "warning" | "danger" | "violet" | "neutral" }
> = {
  VALIDADO: { label: "Validado", variant: "success" },
  PENDIENTE: { label: "Pendiente", variant: "neutral" },
  RECHAZADO: { label: "Rechazado", variant: "danger" },
  VENCIDO: { label: "Vencido", variant: "danger" },
  ILEGIBLE: { label: "Ilegible", variant: "violet" },
  SIN_TEXTO: { label: "Sin texto", variant: "warning" },
};

export default function ExpedienteContratista() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useDatos<
    Awaited<ReturnType<typeof obtenerExpedienteContratista>>
  >(["expediente-contratista", params.id], () => obtenerExpedienteContratista(params.id));

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const tipos = useDatos(["tipos-personal"], listarTiposPersonal);
  const puedeEditar =
    sesion.data?.roles.some((r) => r === "ADMIN" || r === "TALENTO_HUMANO") ?? false;

  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState<EntradaContratista | null>(null);
  const [subiendo, setSubiendo] = useState(false);

  function abrirEdicion() {
    if (!data) return;
    const c = data.contratista;
    setForm({
      nombres: c.nombres,
      apellidos: c.apellidos,
      documento: c.documento,
      tipoPersonal: c.tipoPersonal,
      profesion: c.profesion,
      especialidad: c.especialidad,
      telefono: c.telefono ?? "",
      email: c.email,
    });
    setEditando(true);
  }

  async function guardar() {
    if (!form) return;
    setGuardando(true);
    try {
      await actualizarContratista(params.id, form);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expediente-contratista", params.id] }),
        queryClient.invalidateQueries({ queryKey: ["contratistas"] }),
      ]);
      setEditando(false);
      toast.success("Datos del contratista actualizados.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(estado: "APROBADO" | "RECHAZADO" | "EN_VERIFICACION") {
    try {
      await cambiarEstadoContratista(params.id, estado);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expediente-contratista", params.id] }),
        queryClient.invalidateQueries({ queryKey: ["contratistas"] }),
      ]);
      toast.success(`Expediente marcado como ${estado.toLowerCase().replace(/_/g, " ")}.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function revisar(documentoId: string, estado: "VALIDADO" | "RECHAZADO") {
    try {
      await revisarDocumentoContratista(documentoId, estado);
      await queryClient.invalidateQueries({
        queryKey: ["expediente-contratista", params.id],
      });
      toast.success(estado === "VALIDADO" ? "Documento validado." : "Documento rechazado.");
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function subir(archivo: File) {
    setSubiendo(true);
    try {
      const cuerpo = new FormData();
      cuerpo.set("archivo", archivo);
      cuerpo.set("destino", "contratista");
      cuerpo.set("id", params.id);
      const res = await fetch("/api/documentos", { method: "POST", body: cuerpo });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.error ?? "No se pudo subir el documento.");
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: ["expediente-contratista", params.id],
      });
      toast.success("Documento subido y clasificado.");
    } catch {
      toast.error("No se pudo subir el documento.");
    } finally {
      setSubiendo(false);
    }
  }

  async function refrescarDocumentos() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["expediente-contratista", params.id] }),
      queryClient.invalidateQueries({ queryKey: ["contratistas"] }),
    ]);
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
        title="No se pudo cargar el expediente"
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

  const c = data.contratista;
  const hojaDeVida = data.documentos.find((d) => d.codigo.startsWith("HOJA_DE_VIDA"));
  const otrosDocumentos = data.documentos.filter((d) => d !== hojaDeVida);

  const enEjecucion = data.contratos.filter((k) => k.estado === "EN_EJECUCION").length;
  const ejecucionPromedio = data.contratos.length
    ? Math.round(
        data.contratos.reduce((s, k) => s + k.ejecucion, 0) / data.contratos.length,
      )
    : 0;

  const vencidos = data.documentos.filter(
    (d) => d.estado === "VENCIDO" || (d.vencimiento && (daysUntil(d.vencimiento) ?? 0) < 0),
  ).length;

  return (
    <>
      <Link
        href="/dashboard/contratistas"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a contratistas
      </Link>

      <PageHeader
        eyebrow={`Expediente ${c.documento}`}
        title={`${c.nombres} ${c.apellidos}`}
        description={`${c.profesion || NOMBRE_TIPO[c.tipoPersonal]}${
          c.especialidad ? ` · ${c.especialidad}` : ""
        } · ${NOMBRE_TIPO[c.tipoPersonal]} · vinculado desde el ${formatDate(c.creadoEn)}.`}
        actions={
          <>
            {puedeEditar && (
              <>
                <Button variant="secondary" onClick={abrirEdicion}>
                  <Pencil className="h-4 w-4" /> Editar datos
                </Button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                  <Upload className="h-4 w-4" />
                  {subiendo ? "Subiendo…" : "Subir documento"}
                  <input
                    type="file"
                    className="sr-only"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    disabled={subiendo}
                    onChange={(e) => {
                      const archivo = e.target.files?.[0];
                      if (archivo) void subir(archivo);
                      e.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
            <Button variant="secondary" asChild>
              <Link href="/dashboard/radicaciones">
                <FolderOpen className="h-4 w-4" /> Ver radicaciones
              </Link>
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <EstadoContratistaBadge estado={c.estado} />
        <TipoPersonalBadge tipo={c.tipoPersonal} />
        <Badge variant="outline">
          <IdCard className="h-3 w-3" aria-hidden="true" /> {c.documento}
        </Badge>
        {c.email && (
          <Badge variant="outline">
            <Mail className="h-3 w-3" aria-hidden="true" /> {c.email}
          </Badge>
        )}
        {c.telefono && (
          <Badge variant="outline">
            <Phone className="h-3 w-3" aria-hidden="true" /> {c.telefono}
          </Badge>
        )}
        {puedeEditar && c.estado !== "APROBADO" && (
          <Button size="sm" variant="soft" onClick={() => cambiarEstado("APROBADO")}>
            <Check className="h-3.5 w-3.5" /> Aprobar expediente
          </Button>
        )}
        {puedeEditar && c.estado !== "RECHAZADO" && (
          <Button size="sm" variant="ghost" onClick={() => cambiarEstado("RECHAZADO")}>
            <X className="h-3.5 w-3.5" /> Rechazar
          </Button>
        )}
      </div>

      {vencidos > 0 && (
        <Alert tipo="warning" title={`${vencidos} documento(s) vencido(s)`} className="mb-6">
          Un documento vencido no habilita el contrato hasta que se cargue el soporte vigente. Revisa
          el expediente documental antes de aprobar un nuevo contrato.
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Resumen
          icono={ShieldCheck}
          label="Expediente documental"
          valor={formatPercent(c.completitud)}
          detalle={`${c.documentosFaltantes} faltan · ${vencidos} vencidos`}
          destacado={c.completitud < 100}
        />
        <Resumen
          icono={BriefcaseBusiness}
          label="Contratos"
          valor={String(data.contratos.length)}
          detalle={`${enEjecucion} en ejecución`}
        />
        <Resumen
          icono={FileSignature}
          label="Ejecución promedio"
          valor={formatPercent(ejecucionPromedio)}
          detalle={`${data.informes.length} informe(s) radicado(s)`}
        />
        <Resumen
          icono={Receipt}
          label="Cuentas de cobro"
          valor={String(data.cuentas.length)}
          detalle={`${data.actas.length} acta(s) asociada(s)`}
        />
      </div>

      {/* Hoja de vida y documentos */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Precontractual">Hoja de vida y documentos</CardTitle>
            <CardDescription>
              Originales del expediente. La hoja de vida es el primer requisito del checklist: sin
              ella no se puede evaluar el perfil ni habilitar el contrato.
            </CardDescription>
          </div>
          <div className="w-full max-w-xs">
            <Progress value={c.completitud} label="Completitud del expediente" />
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
              hojaDeVida ? "border-slate-200 bg-slate-50" : "border-amber-200 bg-amber-50"
            }`}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                <FileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {hojaDeVida ? hojaDeVida.nombre : "Hoja de vida"}
                </p>
                {hojaDeVida ? (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {hojaDeVida.nombreArchivo ?? "Documento cargado"} · subida el{" "}
                    {formatDate(hojaDeVida.creadoEn)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Sin hoja de vida cargada. Es un requisito obligatorio del checklist.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hojaDeVida ? (
                <>
                  <Badge variant={ESTADO_DOC[hojaDeVida.estado].variant}>
                    {ESTADO_DOC[hojaDeVida.estado].label}
                  </Badge>
                  {puedeEditar && (
                    <ReemplazarDocumento
                      destino="contratista"
                      id={params.id}
                      documentoId={hojaDeVida.id}
                      onReemplazado={() => void refrescarDocumentos()}
                    />
                  )}
                  <DescargarDocumento documento={hojaDeVida} />
                </>
              ) : (
                <Badge variant="warning">Falta</Badge>
              )}
            </div>
          </div>

          {otrosDocumentos.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Documento
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Estado
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Vence
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Confianza IA
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Archivo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {otrosDocumentos.map((d) => {
                    const est = ESTADO_DOC[d.estado];
                    const dias = daysUntil(d.vencimiento);
                    return (
                      <tr key={d.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                            <span className="font-medium text-slate-800">{d.nombre}</span>
                          </span>
                          <span className="ml-6 block text-[11px] uppercase tracking-wide text-slate-400">
                            {d.codigo}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={est.variant}>{est.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          {d.vencimiento ? (
                            <span
                              className={`text-xs ${
                                dias !== null && dias < 0
                                  ? "font-semibold text-red-600"
                                  : dias !== null && dias <= 30
                                    ? "font-semibold text-amber-600"
                                    : "text-slate-600"
                              }`}
                            >
                              {formatDate(d.vencimiento)}
                              {dias !== null && ` · ${dias < 0 ? `venció hace ${Math.abs(dias)} d` : `faltan ${dias} d`}`}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">Sin vencimiento</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {d.confianza != null && d.confianza > 0 ? (
                            <span
                              className={`font-bold tabular-nums ${
                                d.confianza >= 90
                                  ? "text-emerald-600"
                                  : d.confianza >= 70
                                    ? "text-amber-600"
                                    : "text-red-600"
                              }`}
                            >
                              {formatPercent(d.confianza)}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {puedeEditar && (
                              <ReemplazarDocumento
                                destino="contratista"
                                id={params.id}
                                documentoId={d.id}
                                onReemplazado={() => void refrescarDocumentos()}
                              />
                            )}
                            {puedeEditar && d.estado !== "VALIDADO" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                micro
                                aria-label={`Validar ${d.nombre}`}
                                title="Validar documento"
                                onClick={() => revisar(d.id, "VALIDADO")}
                              >
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              </Button>
                            )}
                            {puedeEditar && d.estado !== "RECHAZADO" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                micro
                                aria-label={`Rechazar ${d.nombre}`}
                                title="Rechazar documento"
                                onClick={() => revisar(d.id, "RECHAZADO")}
                              >
                                <X className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            )}
                            <DescargarDocumento documento={d} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              No hay otros documentos cargados en el expediente.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Contratos */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Contractual">Contratos del contratista</CardTitle>
            <CardDescription>
              Todos los contratos OPS vinculados a esta persona, con su ejecución y vigencia.
            </CardDescription>
          </div>
          <Badge variant="neutral">{data.contratos.length} contrato(s)</Badge>
        </CardHeader>

        {data.contratos.length ? (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                  <tr>
                    {["Contrato", "Modalidad", "Estado", "Valor total", "Ejecución", "Vigencia", ""].map(
                      (h, i) => (
                        <th
                          key={h || i}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                            i >= 3 && i <= 4 ? "text-right" : i === 6 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.contratos.map((k) => (
                    <tr key={k.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className="block font-medium text-slate-800">{k.numero}</span>
                        <span className="block text-xs text-slate-400">{k.dependencia || "Sin dependencia"}</span>
                      </td>
                      <td className="px-4 py-3">
                        <ModalidadBadge modalidad={k.modalidad} />
                      </td>
                      <td className="px-4 py-3">
                        <EstadoContratoBadge estado={k.estado} />
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-700">
                        {formatMoney(k.valorTotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-bold tabular-nums text-slate-700">
                          {formatPercent(k.ejecucion)}
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          {k.actividadesValidadas}/{k.actividadesTotal} actividades
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(k.inicio)} → {formatDate(k.fin)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="soft" size="sm" micro asChild>
                          <Link href={`/dashboard/contratos/${k.id}`}>Abrir</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        ) : (
          <CardContent>
            <p className="text-sm text-slate-500">
              Esta persona aún no tiene contratos registrados. Los contratos se crean desde el módulo
              de Contratos una vez aprobada la carpeta precontractual.
            </p>
          </CardContent>
        )}
      </Card>

      {/* Informes y cuentas */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Ejecución">Informes mensuales</CardTitle>
              <CardDescription>Actividades reportadas y validadas por el supervisor.</CardDescription>
            </div>
            <Badge variant="neutral">{data.informes.length}</Badge>
          </CardHeader>
          {data.informes.length ? (
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                    <tr>
                      {["Informe", "Periodo", "Estado", "Ejec."].map((h, i) => (
                        <th
                          key={h}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                            i === 3 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.informes.map((i) => (
                      <tr key={i.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="block font-medium text-slate-800">{i.numero}</span>
                          <span className="block text-xs text-slate-400">{i.contrato}</span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{i.periodo}</td>
                        <td className="px-4 py-3">
                          <EstadoInformeBadge estado={i.estado} />
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-700">
                          {formatPercent(i.ejecucion)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          ) : (
            <CardContent>
              <p className="text-sm text-slate-500">Sin informes radicados todavía.</p>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Ejecución y cobro">Cuentas de cobro</CardTitle>
              <CardDescription>Cobros parciales y finales asociados a los informes.</CardDescription>
            </div>
            <Badge variant="neutral">{data.cuentas.length}</Badge>
          </CardHeader>
          {data.cuentas.length ? (
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                    <tr>
                      {["Cuenta", "Periodo", "Estado", "Valor"].map((h, i) => (
                        <th
                          key={h}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                            i === 3 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.cuentas.map((cc) => (
                      <tr key={cc.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="block font-medium text-slate-800">{cc.numero}</span>
                          <span className="block text-xs text-slate-400">
                            {cc.tipo === "FINAL" ? "Final" : "Parcial"} · {cc.contrato}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">{cc.periodo}</td>
                        <td className="px-4 py-3">
                          <EstadoCobroBadge estado={cc.estado} />
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-700">
                          {formatMoney(cc.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          ) : (
            <CardContent>
              <p className="text-sm text-slate-500">Sin cuentas de cobro registradas.</p>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Actas y radicaciones */}
      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Poscontractual">Actas de supervisión</CardTitle>
              <CardDescription>Certificaciones que soportan cada pago.</CardDescription>
            </div>
            <Badge variant="neutral">{data.actas.length}</Badge>
          </CardHeader>
          {data.actas.length ? (
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                    <tr>
                      {["Acta", "Estado", "Valor", ""].map((h, i) => (
                        <th
                          key={h || i}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                            i >= 2 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.actas.map((a) => (
                      <tr key={a.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            {a.borradorIA && (
                              <Sparkles className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
                            )}
                            {a.numero}
                          </span>
                          <span className="block text-xs text-slate-400">
                            {a.tipo === "FINAL" ? "Final" : "Parcial"} · {a.contrato}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <EstadoActaBadge estado={a.estado} />
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-700">
                          {formatMoney(a.valor)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="ghost" size="sm" micro asChild>
                            <Link href={`/dashboard/actas/${a.id}`}>Abrir</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          ) : (
            <CardContent>
              <p className="text-sm text-slate-500">Sin actas generadas.</p>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Precontractual">Radicaciones</CardTitle>
              <CardDescription>Carpetas recibidas y su clasificación con IA.</CardDescription>
            </div>
            <Badge variant="neutral">{data.radicaciones.length}</Badge>
          </CardHeader>
          {data.radicaciones.length ? (
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                  <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                    <tr>
                      {["Radicado", "Estado", "Confianza", ""].map((h, i) => (
                        <th
                          key={h || i}
                          scope="col"
                          className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 ${
                            i >= 2 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.radicaciones.map((r) => (
                      <tr key={r.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="block font-medium text-slate-800">{r.radicado}</span>
                          <span className="block text-xs text-slate-400">
                            {formatDate(r.fecha)} · {r.documentosDetectados} documento(s)
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <EstadoRadicacionBadge estado={r.estado} />
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-700">
                          {formatPercent(r.confianzaPromedio)}
                          {r.faltantes > 0 && (
                            <span className="block text-[11px] font-semibold text-amber-600">
                              {r.faltantes} faltante(s)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button variant="soft" size="sm" micro asChild>
                            <Link href={`/dashboard/radicaciones/${r.id}`}>Revisar</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          ) : (
            <CardContent>
              <p className="text-sm text-slate-500">Sin radicaciones registradas.</p>
            </CardContent>
          )}
        </Card>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Los datos personales de este expediente sólo se muestran a usuarios con sesión iniciada.
      </p>

      <Dialog open={editando} onOpenChange={setEditando}>
        <DialogContent
          title="Editar datos del contratista"
          description="Los cambios quedan registrados en la auditoría con tu usuario."
          size="lg"
        >
          {form && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="e-nombres" required>Nombres</Label>
                <Input
                  id="e-nombres"
                  value={form.nombres}
                  onChange={(e) => setForm({ ...form, nombres: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-apellidos" required>Apellidos</Label>
                <Input
                  id="e-apellidos"
                  value={form.apellidos}
                  onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-documento" required>Documento</Label>
                <Input
                  id="e-documento"
                  value={form.documento}
                  onChange={(e) => setForm({ ...form, documento: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-tipo" required>Tipo de personal</Label>
                <Select
                  id="e-tipo"
                  value={form.tipoPersonal}
                  onChange={(e) => setForm({ ...form, tipoPersonal: e.target.value })}
                >
                  {(tipos.data ?? []).map((t) => (
                    <option key={t.codigo} value={t.codigo}>
                      {t.nombre}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-profesion">Profesión</Label>
                <Input
                  id="e-profesion"
                  value={form.profesion ?? ""}
                  onChange={(e) => setForm({ ...form, profesion: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-especialidad">Especialidad</Label>
                <Input
                  id="e-especialidad"
                  value={form.especialidad ?? ""}
                  onChange={(e) => setForm({ ...form, especialidad: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-telefono">Teléfono</Label>
                <Input
                  id="e-telefono"
                  value={form.telefono ?? ""}
                  onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="e-email">Correo</Label>
                <Input
                  id="e-email"
                  type="email"
                  value={form.email ?? ""}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setEditando(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button onClick={guardar} loading={guardando}>
              Guardar cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Descarga el original. Si el archivo no está en el disco, muestra el motivo real. */
function DescargarDocumento({ documento }: { documento: DocumentoExpediente }) {
  const [cargando, setCargando] = useState(false);

  async function descargar() {
    setCargando(true);
    try {
      const res = await fetch(`/api/documentos/contratista/${documento.id}/archivo`);
      if (!res.ok) {
        const cuerpo = await res.json().catch(() => null);
        toast.error(cuerpo?.error ?? "No se pudo descargar el documento.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = documento.nombreArchivo ?? `${documento.codigo}.pdf`;
      enlace.click();
      URL.revokeObjectURL(url);
    } finally {
      setCargando(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" micro onClick={descargar} loading={cargando}>
      <Download className="h-3.5 w-3.5" /> Descargar
    </Button>
  );
}

function Resumen({
  icono: Icono,
  label,
  valor,
  detalle,
  destacado,
}: {
  icono: typeof FileText;
  label: string;
  valor: string;
  detalle: string;
  destacado?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Icono className="h-4 w-4 text-slate-400" aria-hidden="true" />
        <p className="micro-label">{label}</p>
      </div>
      <p
        className={`mt-2 text-3xl font-bold tabular-nums tracking-tight ${
          destacado ? "text-amber-600" : "text-slate-900"
        }`}
      >
        {valor}
      </p>
      <p className="mt-1 text-xs leading-snug text-slate-400">{detalle}</p>
    </div>
  );
}
