"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  CircleAlert,
  FileSignature,
  FolderSearch,
  Info,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { Alert } from "@/components/shared/alert";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Semaforo } from "@/components/ui/badge";
import { Progress } from "@/components/shared/alert";
import { EstadoContratoBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import {
  listarAlertas,
  listarContratos,
  listarKpis,
  listarRadicaciones,
} from "@/lib/data/repositorio";
import type { Alerta, Contrato, Kpi, Radicacion, SeveridadAlerta } from "@/lib/data/tipos";
import { formatDate, formatPercent, daysUntil } from "@/lib/format";

const NIVEL = {
  ALTA: { icon: CircleAlert, tipo: "danger" as const, label: "Alta" },
  MEDIA: { icon: BellRing, tipo: "warning" as const, label: "Media" },
  INFO: { icon: Info, tipo: "info" as const, label: "Información" },
} satisfies Record<SeveridadAlerta, { icon: typeof CircleAlert; tipo: "danger" | "warning" | "info"; label: string }>;

export default function Panel() {
  const kpis = useDatos<Kpi[]>(["kpis"], listarKpis);
  const alertas = useDatos<Alerta[]>(["alertas"], listarAlertas);
  const contratos = useDatos<Contrato[]>(["contratos"], listarContratos);
  const radicaciones = useDatos<Radicacion[]>(["radicaciones"], listarRadicaciones);

  const columnasContratos: Columna<Contrato>[] = [
    {
      key: "contrato",
      header: "Contrato",
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-800">{c.numero}</span>
          <span className="block text-xs text-slate-400">{c.dependencia}</span>
        </div>
      ),
    },
    { key: "contratista", header: "Contratista", render: (c) => c.contratista },
    { key: "estado", header: "Estado", render: (c) => <EstadoContratoBadge estado={c.estado} /> },
    {
      key: "ejecucion",
      header: "Ejecución",
      align: "right",
      render: (c) => (
        <div className="ml-auto w-28">
          <Progress value={c.ejecucion} />
          <span className="mt-1 block text-xs font-bold text-slate-600">
            {formatPercent(c.ejecucion)}
          </span>
        </div>
      ),
    },
    {
      key: "fin",
      header: "Vence",
      align: "right",
      render: (c) => {
        const d = daysUntil(c.fin);
        const color = d === null ? "gris" : d < 0 ? "rojo" : d <= 30 ? "ambar" : "verde";
        return (
          <div className="flex justify-end">
            <Semaforo color={color}>{formatDate(c.fin)}</Semaforo>
          </div>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Panel de control"
        description="Consolidado de contratos OPS, alertas documentales y estados del ciclo precontractual, contractual y poscontractual."
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link href="/dashboard/radicaciones">
                <FolderSearch className="h-4 w-4" /> Radicaciones
              </Link>
            </Button>
            <Button asChild>
              <Link href="/dashboard/actas">
                <FileSignature className="h-4 w-4" /> Actas del período
              </Link>
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)
          : (kpis.data ?? []).map((k) => <KpiCard key={k.label} kpi={k} />)}
      </div>

      {/* Alertas + radicaciones */}
      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle eyebrow="Atención prioritaria">Alertas abiertas</CardTitle>
              <CardDescription>Vencimientos, faltantes y inconsistencias detectadas.</CardDescription>
            </div>
            <Button variant="secondary" size="sm" asChild>
              <Link href="/dashboard/alertas">
                Ver todas <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3 p-4 sm:p-5">
            {alertas.isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-16 rounded-xl" />
              ))}
            {alertas.isError && (
              <Alert tipo="danger" title="No se pudieron cargar las alertas">
                {mensajeError(alertas.error)}
              </Alert>
            )}
            {(alertas.data ?? [])
              .filter((a) => !a.leida)
              .slice(0, 4)
              .map((a) => {
                const nivel = NIVEL[a.severidad];
                const Icon = nivel.icon;
                return (
                  <div
                    key={a.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
                  >
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        nivel.tipo === "danger"
                          ? "bg-red-50 text-red-600"
                          : nivel.tipo === "warning"
                            ? "bg-amber-50 text-amber-600"
                            : "bg-blue-50 text-blue-600"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800">{a.titulo}</p>
                        <Badge variant={nivel.tipo === "danger" ? "danger" : nivel.tipo === "warning" ? "warning" : "info"} size="sm">
                          {nivel.label}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{a.detalle}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-400">{formatDate(a.fecha)}</span>
                  </div>
                );
              })}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle eyebrow="Precontractual">Radicaciones recientes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {radicaciones.isLoading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton h-14 rounded-xl" />
                ))}
              {(radicaciones.data ?? []).slice(0, 4).map((r) => (
                <Link
                  key={r.id}
                  href={`/dashboard/radicaciones/${r.id}`}
                  className="block rounded-xl border border-slate-200 p-3 transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-800">
                      {r.contratista}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400">
                      {r.radicado}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="micro-label">{r.tipoPersonal.toLowerCase()}</span>
                    <span className="text-xs font-bold text-slate-500">
                      {r.documentosDetectados} docs · {formatPercent(r.confianzaPromedio)} IA
                    </span>
                  </div>
                </Link>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle eyebrow="Tendencia">Ejecución promedio</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-4">
                <div>
                  <p className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">
                    {contratos.data
                      ? formatPercent(
                          Math.round(
                            contratos.data
                              .filter((c) => c.estado === "EN_EJECUCION")
                              .reduce((s, c) => s + c.ejecucion, 0) /
                              Math.max(1, contratos.data.filter((c) => c.estado === "EN_EJECUCION").length),
                          ),
                        )
                      : "—"}
                  </p>
                  <p className="micro-label mt-1">Contratos en ejecución</p>
                </div>
                <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <TrendingUp className="h-3 w-3" /> +9 %
                </span>
              </div>
              <Progress
                value={
                  contratos.data
                    ? Math.round(
                        contratos.data
                          .filter((c) => c.estado === "EN_EJECUCION")
                          .reduce((s, c) => s + c.ejecucion, 0) /
                          Math.max(1, contratos.data.filter((c) => c.estado === "EN_EJECUCION").length),
                      )
                    : 0
                }
                className="mt-4"
              />
              <p className="mt-3 text-xs text-slate-400">
                Promedio simple de los contratos activos al corte de hoy.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Contratos */}
      <Card className="mt-6">
        <CardHeader>
          <div>
            <CardTitle eyebrow="Contractual">Contratos en curso</CardTitle>
            <CardDescription>Modalidad, estado de ejecución y vencimiento.</CardDescription>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/dashboard/contratos">
              Ver todos <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <DataTable
          columnas={columnasContratos}
          filas={(contratos.data ?? []).filter((c) => c.estado === "EN_EJECUCION")}
          clave={(c) => c.id}
          cargando={contratos.isLoading}
          error={contratos.isError ? mensajeError(contratos.error) : null}
          onReintentar={() => contratos.refetch()}
          vacioTitulo="Sin contratos en ejecución"
          vacioDescripcion="Los contratos aparecerán aquí cuando queden firmados."
        />
      </Card>
    </>
  );
}
