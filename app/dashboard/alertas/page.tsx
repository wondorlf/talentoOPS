"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { BellRing, CheckCheck, CircleAlert, Info } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { listarAlertas } from "@/lib/data/repositorio";
import { atenderAlerta } from "@/lib/data/escrituras";
import type { Alerta, SeveridadAlerta } from "@/lib/data/tipos";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";

const SEVERIDADES = [
  { valor: "TODOS", label: "Todas las severidades" },
  { valor: "ALTA", label: "Alta" },
  { valor: "MEDIA", label: "Media" },
  { valor: "INFO", label: "Información" },
];

const ESTILO = {
  ALTA: {
    icon: CircleAlert,
    wrap: "border-red-200 bg-red-50",
    iconColor: "text-red-600",
    variante: "danger" as const,
    label: "Alta",
  },
  MEDIA: {
    icon: BellRing,
    wrap: "border-amber-200 bg-amber-50",
    iconColor: "text-amber-600",
    variante: "warning" as const,
    label: "Media",
  },
  INFO: {
    icon: Info,
    wrap: "border-blue-200 bg-blue-50",
    iconColor: "text-blue-600",
    variante: "info" as const,
    label: "Información",
  },
} satisfies Record<SeveridadAlerta, object>;

export default function Alertas() {
  const { data, isLoading, isError, error, refetch } = useDatos<Alerta[]>(
    ["alertas"],
    listarAlertas,
  );
  const [severidad, setSeveridad] = useState("TODOS");
  const [busqueda, setBusqueda] = useState("");
  const queryClient = useQueryClient();

  async function marcarLeida(a: Alerta) {
    try {
      await atenderAlerta(a.id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["alertas"] }),
        queryClient.invalidateQueries({ queryKey: ["kpis"] }),
      ]);
      toast.success(`Alerta «${a.titulo}» marcada como atendida.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  async function marcarTodas() {
    const pendientes = (data ?? []).filter((a) => !a.leida);
    if (!pendientes.length) {
      toast.info("No hay alertas pendientes.");
      return;
    }
    try {
      await Promise.all(pendientes.map((a) => atenderAlerta(a.id)));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["alertas"] }),
        queryClient.invalidateQueries({ queryKey: ["kpis"] }),
      ]);
      toast.success(`${pendientes.length} alerta(s) marcadas como atendidas.`);
    } catch (e) {
      toast.error(mensajeError(e));
    }
  }

  /**
   * Ruta donde se corrige la alerta.
   *
   * Se prioriza el registro concreto (contratista, contrato, acta o informe).
   * Si la alerta no trae `entidadId`, se cae al módulo correcto según el tipo,
   * para que la campana y la tarjeta nunca queden sin acción.
   */
  function rutaDe(a: Alerta): string | null {
    switch (a.entidadTipo) {
      case "CONTRATISTA":
        return a.entidadId
          ? `/dashboard/contratistas/${a.entidadId}`
          : "/dashboard/contratistas";
      case "CONTRATO":
        return a.entidadId ? `/dashboard/contratos/${a.entidadId}` : "/dashboard/contratos";
      case "ACTA":
        return a.entidadId ? `/dashboard/actas/${a.entidadId}` : "/dashboard/actas";
      case "INFORME":
        return a.entidadId ? `/dashboard/informes/${a.entidadId}` : "/dashboard/informes";
      case "CUENTA_COBRO":
        return "/dashboard/cobros";
      default:
        break;
    }

    if (a.tipo.includes("CONTRATO")) return "/dashboard/contratos";
    if (a.tipo.includes("ACTA")) return "/dashboard/actas";
    if (a.tipo.includes("INFORME") || a.tipo.includes("SOPORTE")) return "/dashboard/informes";
    if (a.tipo.includes("CUENTA") || a.tipo.includes("COBRO")) return "/dashboard/cobros";
    if (a.tipo.includes("DOCUMENTO") || a.tipo.includes("APORTE")) {
      return "/dashboard/contratistas";
    }
    return null;
  }

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter(
      (a) =>
        (severidad === "TODOS" || a.severidad === severidad) &&
        (!q || a.titulo.toLowerCase().includes(q) || a.detalle.toLowerCase().includes(q)),
    );
  }, [data, severidad, busqueda]);

  return (
    <>
      <PageHeader
        eyebrow="Control"
        title="Alertas"
        description="Vencimientos documentales, inconsistencias de ejecución y estados que requieren atención. Las alertas críticas bloquean flujos hasta su resolución."
        actions={
          <Button variant="secondary" onClick={marcarTodas}>
            <CheckCheck className="h-4 w-4" /> Marcar como leídas
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar alerta…"
            aria-label="Buscar alertas"
            className="sm:max-w-sm"
          />
          <Select
            value={severidad}
            onChange={(e) => setSeveridad(e.target.value)}
            aria-label="Filtrar por severidad"
            className="sm:w-56"
          >
            {SEVERIDADES.map((n) => (
              <option key={n.valor} value={n.valor}>
                {n.label}
              </option>
            ))}
          </Select>
          <span className="text-xs text-slate-400 sm:ml-auto">
            {filas.length} de {data?.length ?? 0}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          {isLoading &&
            Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}

          {isError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-800">No se pudieron cargar las alertas</p>
              <p className="mt-1 text-xs text-red-700">{mensajeError(error)}</p>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => refetch()}>
                Reintentar
              </Button>
            </div>
          )}

          {!isLoading && !isError && filas.length === 0 && (
            <EmptyState
              icon={BellRing}
              title="Sin alertas para ese filtro"
              description="Todo en orden. Cambia la severidad o la búsqueda para revisar otros registros."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSeveridad("TODOS");
                    setBusqueda("");
                  }}
                >
                  Limpiar filtros
                </Button>
              }
            />
          )}

          {filas.map((a) => {
            const estilo = ESTILO[a.severidad];
            const Icon = estilo.icon;
            const ruta = rutaDe(a);
            const contenido = (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">{a.titulo}</h2>
                  <Badge variant={estilo.variante} size="sm">
                    {estilo.label}
                  </Badge>
                  {a.leida && (
                    <Badge variant="neutral" size="sm">
                      Leída
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600">{a.detalle}</p>
                <p className="mt-2 font-mono text-[11px] uppercase tracking-wide text-slate-500">
                  {a.entidad} · {formatDate(a.fecha)}
                </p>
              </>
            );
            return (
              <article
                key={a.id}
                className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start ${estilo.wrap}`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/70 ${estilo.iconColor}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {ruta ? (
                  <Link
                    href={ruta}
                    className="min-w-0 flex-1 rounded-lg outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-blue-500/40"
                    title="Abrir el registro para corregirlo"
                  >
                    {contenido}
                  </Link>
                ) : (
                  <div className="min-w-0 flex-1">{contenido}</div>
                )}
                <div className="flex shrink-0 gap-2">
                  {ruta ? (
                    <Button variant="secondary" size="sm" micro asChild>
                      <Link href={ruta}>Corregir</Link>
                    </Button>
                  ) : (
                    <Button variant="secondary" size="sm" micro disabled title="Sin pantalla asociada">
                      Corregir
                    </Button>
                  )}
                  {!a.leida && (
                    <Button variant="soft" size="sm" micro onClick={() => marcarLeida(a)}>
                      Leída
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </Card>
    </>
  );
}
