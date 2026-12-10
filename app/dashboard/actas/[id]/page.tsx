"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams, notFound } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileSignature,
  FileText,
  ScrollText,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, Progress } from "@/components/shared/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EstadoActaBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { obtenerActaDetalle } from "@/lib/data/repositorio";
import { archivarActa, firmarActa } from "@/lib/data/escrituras";
import type { DatosActa } from "@/lib/actas/datos";
import type { EvaluacionCumplimiento } from "@/lib/seguridad-social/cumplimiento";
import { formatMoney, formatNumber, formatDate, formatDateTime } from "@/lib/format";
import { toast } from "sonner";

/**
 * Vista en pantalla del acta de liquidación / certificación.
 *
 * Usa el **mismo** `DatosActa` que alimentan el `.xlsx` y el PDF, de modo que
 * lo que se ve acá es exactamente lo que se imprime. No hay números propios de
 * la pantalla: si la tabla dice 3.000.000, el PDF dice 3.000.000.
 *
 * Lo que esta pantalla existe para hacer es **frenar**: antes de que alguien
 * firme, deja a la vista la base del periodo, las horas certificadas y,
 * sobre todo, cualquier descuadre entre lo que la cuenta de cobro pide y lo
 * que la cláusula de pago dice que corresponde.
 */
export default function DetalleActa() {
  const params = useParams<{ id: string }>();
  const { data, isLoading, isError, error, refetch } = useDatos<DatosActa | null>(
    ["acta", params.id],
    () => obtenerActaDetalle(params.id),
  );

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const [procesando, setProcesando] = useState(false);
  const puedeFirmar =
    sesion.data?.roles.some((r) => ["ADMIN", "GERENCIA", "SUPERVISOR"].includes(r)) ?? false;
  const puedeArchivar =
    sesion.data?.roles.some((r) => ["ADMIN", "GERENCIA", "JURIDICO"].includes(r)) ?? false;

  async function firmar() {
    setProcesando(true);
    try {
      await firmarActa(params.id);
      await queryClient.invalidateQueries({ queryKey: ["acta", params.id] });
      await queryClient.invalidateQueries({ queryKey: ["actas"] });
      toast.success("Acta firmada. Ya puede descargarse como documento oficial.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setProcesando(false);
    }
  }

  async function archivar() {
    setProcesando(true);
    try {
      await archivarActa(params.id);
      await queryClient.invalidateQueries({ queryKey: ["acta", params.id] });
      await queryClient.invalidateQueries({ queryKey: ["actas"] });
      toast.success("Acta archivada.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setProcesando(false);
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
        title="No se pudo cargar el acta"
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

  const { periodo, contrato, balance, planillas, firmas } = data;
  const firmada = data.estado === "FIRMADA" || data.estado === "ARCHIVADA";
  const descuadre = periodo ? data.valorAPagar !== periodo.valorEsperado : false;
  const ss = data.seguridadSocial;
  const ssCierre = data.seguridadSocialCierre;
  const sinSeguridadSocial = ss ? !ss.cumple : false;
  const tieneAdvertencia =
    Boolean(periodo?.advertencia) || descuadre || !balance.cuadra || sinSeguridadSocial;

  return (
    <>
      <Link
        href="/dashboard/actas"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a actas
      </Link>

      <PageHeader
        eyebrow={`${data.tipo === "LIQUIDACION" ? "Acta de liquidación" : "Certificación de cumplimiento"} ${data.numero}`}
        title={contrato.contratista}
        description={`${contrato.numero} · ${contrato.objeto}`}
        actions={
          <>
            {puedeFirmar && !firmada && (
              <Button onClick={firmar} loading={procesando}>
                <FileSignature className="h-4 w-4" /> Firmar acta
              </Button>
            )}
            {puedeArchivar && data.estado === "FIRMADA" && (
              <Button variant="secondary" onClick={archivar} loading={procesando}>
                Archivar
              </Button>
            )}
            <Button variant="secondary" asChild>
              <a href={`/api/actas/${params.id}/excel`}>
                <FileSpreadsheet className="h-4 w-4" /> Descargar Excel
              </a>
            </Button>
            <Button asChild>
              <a href={`/api/actas/${params.id}/pdf`}>
                <Download className="h-4 w-4" /> Descargar PDF
              </a>
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <EstadoActaBadge estado={data.estado} />
        <Badge variant={periodo?.proporcional ? "warning" : "neutral"}>
          {periodo?.nombreBase ?? "Sin periodo"}
        </Badge>
        <Badge variant={data.seguridadSocial?.cumple ? "success" : "danger"}>
          40 % {data.seguridadSocial?.cumple ? "acreditado" : "sin acreditar"}
        </Badge>
        <Badge variant="outline">Emitida el {formatDate(data.fechaEmision)}</Badge>
      </div>

      {/* Lo que debe verse antes de firmar */}
      {tieneAdvertencia && (
        <Alert
          tipo="warning"
          title="Hay puntos que resolver antes de firmar"
          className="mb-6"
        >
          <ul className="list-disc space-y-1 pl-4">
            {periodo?.advertencia && <li>{periodo.advertencia}</li>}
            {ss?.observacion && <li>{ss.observacion}</li>}
            {descuadre && periodo && (
              <li>
                La cuenta de cobro pide <strong>{formatMoney(data.valorAPagar)}</strong> pero la
                cláusula de pago del contrato calcula <strong>{formatMoney(periodo.valorEsperado)}</strong>{" "}
                para este periodo. La diferencia es de{" "}
                <strong>{formatMoney(Math.abs(data.valorAPagar - periodo.valorEsperado))}</strong>.
              </li>
            )}
            {!balance.cuadra && (
              <li>
                El balance financiero no cuadra: valor del contrato, ejecutado y saldo no cierran.
                Revisa las certificaciones antes de liquidar.
              </li>
            )}
            {periodo?.proporcional && (
              <li>
                Este acta liquida de forma <strong>proporcional</strong> a horas cumplidas, no por
                mes completo. Queda impreso en el documento.
              </li>
            )}
          </ul>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Resumen
          label="Valor a pagar"
          valor={formatMoney(data.valorAPagar)}
          detalle={data.valorLetras}
          destacado
        />
        <Resumen
          label="Base del periodo"
          valor={periodo?.nombreBase ?? "—"}
          detalle={periodo?.etiqueta ?? "Sin periodo definido"}
        />
        <Resumen
          label="% Ejecución"
          valor={`${data.porcentajeEjecucion} %`}
          detalle={`${formatMoney(balance.totalEjecutado)} de ${formatMoney(balance.valorContrato)}`}
        />
        <Resumen
          label="Horas certificadas"
          valor={periodo?.horasCertificadas != null ? formatNumber(periodo.horasCertificadas) : "—"}
          detalle={
            periodo?.horasContratadas != null
              ? `de ${formatNumber(periodo.horasContratadas)} contratadas`
              : "contrato no por horas"
          }
        />
      </div>

      {/* Periodo */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Cláusula de pago">Periodo certificado</CardTitle>
            <CardDescription>
              {periodo?.descripcionBase ??
                "El contrato no declara una base de periodo; revisa la cláusula de pago."}
            </CardDescription>
          </div>
          {periodo && (
            <Badge variant={periodo.proporcional ? "warning" : "info"}>
              {periodo.proporcional ? "Liquidación proporcional" : "Mes íntegro"}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Dato label="Periodo" valor={periodo?.etiqueta ?? "—"} />
          <Dato
            label="Rango de fechas"
            valor={
              periodo?.desde && periodo?.hasta
                ? `${formatDate(periodo.desde)} al ${formatDate(periodo.hasta)}`
                : "—"
            }
          />
          <Dato
            label="Valor que corresponde"
            valor={periodo ? formatMoney(periodo.valorEsperado) : "—"}
          />
          <Dato label="Valor que pide la cuenta" valor={formatMoney(data.valorAPagar)} />
        </CardContent>
      </Card>

      {/* Contrato */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Encabezado">Datos del contrato</CardTitle>
            <CardDescription>
              {contrato.contratante}
              {contrato.nitContratante ? ` · NIT ${contrato.nitContratante}` : ""}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Dato label="Contrato" valor={contrato.numero} />
          <Dato label="Contratista" valor={`${contrato.contratista} · CC ${contrato.documento}`} />
          <Dato label="Supervisor" valor={contrato.supervisor} />
          <Dato
            label="Vigencia"
            valor={`${formatDate(contrato.fechaInicio)} al ${formatDate(contrato.fechaFin)}`}
          />
          <Dato
            label="Plazo inicial"
            valor={`${formatNumber(contrato.plazoInicialDias)} días`}
          />
          <Dato
            label="Días suspendidos"
            valor={formatNumber(contrato.diasSuspendidos)}
            alerta={contrato.diasSuspendidos > 0}
          />
          <Dato label="Valor inicial" valor={formatMoney(contrato.valorInicial)} />
          <Dato
            label="Adiciones"
            valor={formatMoney(contrato.valorAdiciones)}
            alerta={contrato.valorAdiciones > 0}
          />
          <Dato label="Valor total" valor={formatMoney(contrato.valorTotal)} />
          <Dato label="CDP" valor={data.presupuesto.cdp ?? "—"} />
          <Dato label="RP" valor={data.presupuesto.rp ?? "—"} />
          <Dato label="Rubro" valor={data.presupuesto.rubro ?? "—"} />
        </CardContent>
      </Card>

      {/* Actividades */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Ejecución">Actividades y evidencias</CardTitle>
            <CardDescription>
              Cada actividad aporta su avance sólo si tiene soporte cargado.
            </CardDescription>
          </div>
          <div className="w-full max-w-xs">
            <Progress value={data.porcentajeEjecucion} label="Avance certificado" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                <tr>
                  <th scope="col" className="w-12 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Oblig.
                  </th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Descripción
                  </th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Evidencias
                  </th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Avance
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.actividades.map((a) => (
                  <tr key={a.orden} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs font-bold text-slate-400">{a.orden}</td>
                    <td className="px-4 py-3 text-sm text-slate-800">{a.descripcion}</td>
                    <td
                      className={`px-4 py-3 text-xs ${
                        a.evidencia === "Sin anexo cargado" ? "text-amber-600" : "text-slate-500"
                      }`}
                    >
                      {a.evidencia}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-bold tabular-nums text-slate-700">{a.avance} %</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Balance financiero */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Financiero">Balance del contrato</CardTitle>
            <CardDescription>
              Cada certificación del contrato, con lo ejecutado y lo pagado hasta hoy.
            </CardDescription>
          </div>
          <Badge variant={balance.cuadra ? "success" : "danger"}>
            {balance.cuadra ? "Cuadra" : "No cuadra"}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                <tr>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Detalle
                  </th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Valor
                  </th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Ejecutado
                  </th>
                  <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Pagado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {balance.filas.map((f, i) => (
                  <tr key={`${f.detalle}-${i}`} className="transition-colors hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm text-slate-800">{f.detalle}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {f.valor != null ? formatMoney(f.valor) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {f.ejecutado != null ? formatMoney(f.ejecutado) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {f.pagado != null ? formatMoney(f.pagado) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Control del 40 % */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Artículo 244 Ley 1955 de 2019">
              Control del 40 % de seguridad social
            </CardTitle>
            <CardDescription>
              El contratista debe acreditar el 40 % de lo que cobra, y al cierre el 40 % del valor
              del contrato. Sólo cuenta lo verificado: una planilla subida sin revisar no prueba que
              se pagó.
            </CardDescription>
          </div>
          <ShieldCheck
            className={`h-5 w-5 ${ss?.cumple ? "text-emerald-500" : "text-red-500"}`}
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Control40
              titulo="Del periodo que certifica éste acta"
              evaluacion={ss}
              etiquetaVacia="Sin cobro contra el cual exigir"
            />
            <Control40
              titulo="Al cierre del contrato"
              evaluacion={ssCierre}
              etiquetaVacia=""
            />
          </div>
        </CardContent>
      </Card>

      {/* Seguridad social */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Artículo 244 Ley 1955 de 2019">
              Planillas de seguridad social
            </CardTitle>
            <CardDescription>
              El contratista sustenta sus aportes; el acta los lista como soporte del pago.
            </CardDescription>
          </div>
          <ShieldCheck
            className={`h-5 w-5 ${planillas.length ? "text-emerald-500" : "text-slate-300"}`}
            aria-hidden="true"
          />
        </CardHeader>
        {planillas.length ? (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead className="bg-slate-50 [&>tr]:border-b [&>tr]:border-slate-200">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Planilla
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Periodo salud
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Pension / ARL
                    </th>
                    <th scope="col" className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Plataforma
                    </th>
                    <th scope="col" className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Valor
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {planillas.map((p) => (
                    <tr key={p.planillaNumero} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-800">{p.planillaNumero}</td>
                      <td className="px-4 py-3 text-slate-600">{p.periodoSalud ?? "—"}</td>
                      <td className="px-4 py-3 text-slate-600">{p.periodoPensionArl ?? "—"}</td>
                      <td className="px-4 py-3 text-slate-600">{p.entidad}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                        {formatMoney(p.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        ) : (
          <CardContent>
            <Alert tipo="warning" title="Sin planillas cargadas para este contrato">
              No hay registro de seguridad social. Verifica con el contratista antes de firmar: el
              acta no debe certificar cumplimiento sin el sustento del artículo 244.
            </Alert>
          </CardContent>
        )}
      </Card>

      {/* Observaciones y firmas */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Supervisión">Observaciones</CardTitle>
              <CardDescription>Texto que se imprime en el acta.</CardDescription>
            </div>
            <ScrollText className="h-5 w-5 text-slate-300" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {data.observaciones.length ? (
              <ul className="list-disc space-y-2 pl-4 text-sm text-slate-600">
                {data.observaciones.map((o, i) => (
                  <li key={i}>{o}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-400">Sin observaciones registradas.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle eyebrow="Firmas">Ruta de aprobación</CardTitle>
              <CardDescription>Nadie firma automáticamente.</CardDescription>
            </div>
            <FileSignature className="h-5 w-5 text-slate-300" aria-hidden="true" />
          </CardHeader>
          <CardContent className="space-y-3">
            {firmas.map((f) => (
              <div
                key={f.orden}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{f.nombre}</p>
                  <p className="text-xs text-slate-400">{f.cargo}</p>
                </div>
                {f.firmado ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {f.fechaFirma ? formatDateTime(f.fechaFirma) : "Firmada"}
                  </span>
                ) : (
                  <Badge variant="neutral">Pendiente</Badge>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Base legal */}
      <Card className="mt-6">
        <CardContent className="flex gap-3">
          <FileText className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" aria-hidden="true" />
          <div>
            <p className="micro-label">Base legal</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{data.baseLegal}</p>
          </div>
        </CardContent>
      </Card>

      {tieneAdvertencia && (
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <p className="text-xs text-amber-800">
            Este acta tiene observaciones sin resolver. Puedes descargar el Excel y el PDF para
            revisarlos, pero la firma debería esperar a que los puntos de arriba queden aclarados.
          </p>
        </div>
      )}
    </>
  );
}

function Resumen({
  label,
  valor,
  detalle,
  destacado,
}: {
  label: string;
  valor: string;
  detalle: string;
  destacado?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="micro-label">{label}</p>
      <p
        className={`mt-2 text-2xl font-bold tracking-tight ${
          destacado ? "text-blue-600" : "text-slate-900"
        }`}
      >
        {valor}
      </p>
      <p className="mt-1 text-xs leading-snug text-slate-400">{detalle}</p>
    </div>
  );
}

function Dato({ label, valor, alerta }: { label: string; valor: string; alerta?: boolean }) {
  return (
    <div>
      <p className="micro-label">{label}</p>
      <p className={`mt-1 text-sm font-medium ${alerta ? "text-amber-700" : "text-slate-800"}`}>
        {valor}
      </p>
    </div>
  );
}

/**
 * Un checkpoint del 40 %, con su desglose.
 *
 * Se muestran los tres montos por separado —acreditado, sin verificar y
 * rechazado— porque un solo número oculta lo que más importa: la diferencia
 * entre "no pagó" y "pagó y nadie revisó" tiene una acción distinta.
 */
function Control40({
  titulo,
  evaluacion,
  etiquetaVacia,
}: {
  titulo: string;
  evaluacion: EvaluacionCumplimiento | null;
  etiquetaVacia: string;
}) {
  if (!evaluacion) {
    return (
      <div className="rounded-lg border border-slate-200 p-4">
        <p className="micro-label">{titulo}</p>
        <p className="mt-2 text-sm text-slate-400">{etiquetaVacia || "—"}</p>
      </div>
    );
  }

  const cumple = evaluacion.cumple;
  return (
    <div
      className={`rounded-lg border p-4 ${
        cumple ? "border-emerald-200 bg-emerald-50/50" : "border-red-200 bg-red-50/50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="micro-label">{titulo}</p>
        <Badge variant={cumple ? "success" : "danger"}>
          {cumple ? "Cumple" : "No cumple"}
        </Badge>
      </div>

      <dl className="mt-3 space-y-2 text-sm">
        <Linea etiqueta="Exigido (40 %)" valor={formatMoney(evaluacion.exigido)} />
        <Linea
          etiqueta="Acreditado (verificado)"
          valor={formatMoney(evaluacion.aportado)}
          destacado={cumple}
        />
        {evaluacion.sinVerificar > 0 && (
          <Linea
            etiqueta="Sin verificar — no cuenta"
            valor={formatMoney(evaluacion.sinVerificar)}
            alerta={!cumple}
          />
        )}
        {evaluacion.rechazado > 0 && (
          <Linea
            etiqueta="Rechazado — no cuenta"
            valor={formatMoney(evaluacion.rechazado)}
            alerta
          />
        )}
        <Linea
          etiqueta={cumple ? "Excedente" : "Faltante"}
          valor={formatMoney(Math.abs(evaluacion.diferencia))}
          alerta={!cumple}
        />
      </dl>

      {evaluacion.cobertura != null && (
        <div className="mt-3">
          <Progress value={evaluacion.cobertura} label="Cobertura" />
        </div>
      )}

      {evaluacion.observacion && (
        <p
          className={`mt-3 text-xs leading-relaxed ${
            cumple ? "text-amber-700" : "text-red-700"
          }`}
        >
          {evaluacion.observacion}
        </p>
      )}
    </div>
  );
}

function Linea({
  etiqueta,
  valor,
  destacado,
  alerta,
}: {
  etiqueta: string;
  valor: string;
  destacado?: boolean;
  alerta?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd
        className={`font-semibold tabular-nums ${
          alerta ? "text-red-700" : destacado ? "text-emerald-700" : "text-slate-800"
        }`}
      >
        {valor}
      </dd>
    </div>
  );
}
