"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { Handshake, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Progress } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import {
  EstadoContratoBadge,
  ModalidadBadge,
  TipoPersonalBadge,
} from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { listarContratistas, listarContratos } from "@/lib/data/repositorio";
import { crearContrato, type EntradaContrato } from "@/lib/data/escrituras";
import type { Contrato } from "@/lib/data/tipos";
import { formatDate, formatMoney, formatPercent, daysUntil } from "@/lib/format";
import { toast } from "sonner";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "BORRADOR", label: "Borrador" },
  { valor: "EN_EJECUCION", label: "En ejecución" },
  { valor: "SUSPENDIDO", label: "Suspendido" },
  { valor: "TERMINADO", label: "Terminado" },
  { valor: "LIQUIDADO", label: "Liquidado" },
];

export default function Contratos() {
  const { data, isLoading, isError, error, refetch } = useDatos<Contrato[]>(
    ["contratos"],
    listarContratos,
  );
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const queryClient = useQueryClient();
  const sesion = useSesion();
  const contratistas = useDatos(["contratistas"], listarContratistas);
  const puedeCrear =
    sesion.data?.roles.some((r) =>
      ["ADMIN", "GERENCIA", "JURIDICO", "SUPERVISOR"].includes(r),
    ) ?? false;

  const FORM_VACIO: EntradaContrato = {
    numero: "",
    contratistaId: "",
    objeto: "",
    dependencia: "",
    modalidad: "MONTO_FIJO",
    basePeriodo: "CALENDARIO",
    valorTotal: "",
    fechaInicio: "",
    fechaFin: "",
    cdp: "",
    rp: "",
    rubro: "",
  };
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState<EntradaContrato>(FORM_VACIO);

  const aprobados = (contratistas.data ?? []).filter((c) => c.estado === "APROBADO");

  async function guardarContrato() {
    setGuardando(true);
    try {
      await crearContrato(form);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["contratos"] }),
        queryClient.invalidateQueries({ queryKey: ["kpis"] }),
      ]);
      setNuevoAbierto(false);
      setForm(FORM_VACIO);
      toast.success("Contrato creado en borrador. Actívalo cuando esté firmado.");
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter((c) => {
      const okBusqueda =
        !q ||
        c.numero.toLowerCase().includes(q) ||
        c.contratista.toLowerCase().includes(q) ||
        c.dependencia.toLowerCase().includes(q);
      const okEstado = estado === "TODOS" || c.estado === estado;
      return okBusqueda && okEstado;
    });
  }, [data, busqueda, estado]);

  const columnas: Columna<Contrato>[] = [
    {
      key: "numero",
      header: "Contrato",
      minWidth: 180,
      render: (c) => (
        <div>
          <span className="block font-medium text-slate-800">{c.numero}</span>
          <span className="block text-xs text-slate-400">{c.dependencia}</span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 200,
      render: (c) => (
        <div>
          <span className="block text-slate-700">{c.contratista}</span>
          <span className="mt-1 block">
            <TipoPersonalBadge tipo={c.tipoPersonal} />
          </span>
        </div>
      ),
    },
    { key: "modalidad", header: "Modalidad", render: (c) => <ModalidadBadge modalidad={c.modalidad} /> },
    { key: "estado", header: "Estado", render: (c) => <EstadoContratoBadge estado={c.estado} /> },
    { key: "valor", header: "Valor mensual", align: "right", render: (c) => formatMoney(c.valorMensual) },
    {
      key: "ejecucion",
      header: "Ejecución económica",
      align: "right",
      render: (c) => (
        <div className="ml-auto w-40">
          <Progress value={c.ejecucion} />
          <span className="mt-1 block text-xs font-bold text-slate-600">
            {formatPercent(c.ejecucion)}
          </span>
          <span className="mt-0.5 block text-[11px] text-slate-400">
            {formatMoney(c.valorEjecutado)} de {formatMoney(c.valorTotal)}
          </span>
        </div>
      ),
    },
    {
      key: "vigencia",
      header: "Vigencia",
      align: "right",
      render: (c) => (
        <div className="text-xs">
          <span className="block text-slate-500">{formatDate(c.inicio)}</span>
          <span className="block text-slate-400">→ {formatDate(c.fin)}</span>
          {c.estado === "EN_EJECUCION" && (
            <span
              className={`mt-0.5 block font-bold ${
                (daysUntil(c.fin) ?? 999) < 0
                  ? "text-red-600"
                  : (daysUntil(c.fin) ?? 999) <= 30
                    ? "text-amber-600"
                    : "text-slate-400"
              }`}
            >
              {(daysUntil(c.fin) ?? 0) < 0
                ? "vencido"
                : `faltan ${(daysUntil(c.fin) ?? 0)} d`}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (c) => (
        <Button asChild variant="soft" size="sm" micro>
          <Link href={`/dashboard/contratos/${c.id}`}>Abrir</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Contractual"
        title="Contratos"
        description="Todas las modalidades de pago (por horas, por actividades y monto fijo) con su ejecución y vigencia."
        actions={
          puedeCrear ? (
            <Button onClick={() => setNuevoAbierto(true)}>
              <Plus className="h-4 w-4" /> Nuevo contrato
            </Button>
          ) : undefined
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por número, contratista o dependencia…"
            aria-label="Buscar contratos"
            className="sm:max-w-sm"
          />
          <Select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            aria-label="Filtrar por estado"
            className="sm:w-56"
          >
            {ESTADOS.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.label}
              </option>
            ))}
          </Select>
          <span className="text-xs text-slate-400 sm:ml-auto">
            {filas.length} de {data?.length ?? 0}
          </span>
        </div>

        <DataTable
          columnas={columnas}
          filas={filas}
          clave={(c) => c.id}
          cargando={isLoading}
          error={isError ? mensajeError(error) : null}
          onReintentar={() => refetch()}
          vacioIcono={Handshake}
          vacioTitulo="Sin contratos para ese filtro"
          vacioDescripcion="Ajusta la búsqueda o el estado para ver registros."
        />
      </Card>

      <Dialog open={nuevoAbierto} onOpenChange={setNuevoAbierto}>
        <DialogContent
          title="Nuevo contrato"
          description="Sólo se puede contratar a personas con el expediente aprobado. El contrato nace en borrador."
          size="lg"
        >
          {aprobados.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No hay contratistas aprobados. Primero revisa y aprueba un expediente en{" "}
              <Link href="/dashboard/contratistas" className="font-semibold underline">
                Contratistas
              </Link>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="k-numero" required>Número de contrato</Label>
                <Input
                  id="k-numero"
                  value={form.numero}
                  onChange={(e) => setForm({ ...form, numero: e.target.value })}
                  placeholder="OPS-2026-005"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-contratista" required>Contratista</Label>
                <Select
                  id="k-contratista"
                  value={form.contratistaId}
                  onChange={(e) => setForm({ ...form, contratistaId: e.target.value })}
                >
                  <option value="">Selecciona…</option>
                  {aprobados.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombres} {c.apellidos} · {c.documento}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="k-objeto" required>Objeto</Label>
                <textarea
                  id="k-objeto"
                  value={form.objeto}
                  onChange={(e) => setForm({ ...form, objeto: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Prestación de servicios profesionales en…"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-dependencia">Dependencia</Label>
                <Input
                  id="k-dependencia"
                  value={form.dependencia ?? ""}
                  onChange={(e) => setForm({ ...form, dependencia: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-modalidad" required>Modalidad</Label>
                <Select
                  id="k-modalidad"
                  value={form.modalidad}
                  onChange={(e) =>
                    setForm({ ...form, modalidad: e.target.value as EntradaContrato["modalidad"] })
                  }
                >
                  <option value="MONTO_FIJO">Monto fijo</option>
                  <option value="HORAS">Por horas</option>
                  <option value="ACTIVIDADES">Por actividades</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-base" required>Base del periodo</Label>
                <Select
                  id="k-base"
                  value={form.basePeriodo}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      basePeriodo: e.target.value as EntradaContrato["basePeriodo"],
                    })
                  }
                >
                  <option value="CALENDARIO">Calendario (1 al último día)</option>
                  <option value="CORTE">Corte (10 al 9)</option>
                  <option value="HORAS">Horas certificadas</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-valor" required>Valor total</Label>
                <Input
                  id="k-valor"
                  inputMode="numeric"
                  value={form.valorTotal}
                  onChange={(e) => setForm({ ...form, valorTotal: e.target.value })}
                  placeholder="36000000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-horas">Horas contratadas</Label>
                <Input
                  id="k-horas"
                  inputMode="numeric"
                  value={form.horasContratadas ?? ""}
                  onChange={(e) => setForm({ ...form, horasContratadas: e.target.value })}
                  placeholder="Sólo si la base es horas"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-inicio" required>Fecha de inicio</Label>
                <Input
                  id="k-inicio"
                  type="date"
                  value={form.fechaInicio}
                  onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-fin" required>Fecha de fin</Label>
                <Input
                  id="k-fin"
                  type="date"
                  value={form.fechaFin}
                  onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-cdp">CDP</Label>
                <Input
                  id="k-cdp"
                  value={form.cdp ?? ""}
                  onChange={(e) => setForm({ ...form, cdp: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="k-rp">RP</Label>
                <Input
                  id="k-rp"
                  value={form.rp ?? ""}
                  onChange={(e) => setForm({ ...form, rp: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-2 px-0 pb-0">
            <Button variant="ghost" onClick={() => setNuevoAbierto(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button
              onClick={guardarContrato}
              loading={guardando}
              disabled={aprobados.length === 0}
            >
              Crear contrato
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
