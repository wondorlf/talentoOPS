"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { FolderOpen, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type Columna } from "@/components/shared/data-table";
import { Alert } from "@/components/shared/alert";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { EstadoRadicacionBadge, TipoPersonalBadge } from "@/components/shared/status-badge";
import { useDatos, mensajeError } from "@/hooks/use-datos";
import { useSesion } from "@/hooks/use-sesion";
import { listarContratistas, listarRadicaciones } from "@/lib/data/repositorio";
import { crearRadicacion } from "@/lib/data/escrituras";
import type { Contratista, Radicacion } from "@/lib/data/tipos";
import { NOMBRE_TIPO } from "@/lib/data/tipos";
import { formatDate, formatPercent } from "@/lib/format";
import { toast } from "sonner";

const ESTADOS = [
  { valor: "TODOS", label: "Todos los estados" },
  { valor: "RADICADA", label: "Radicada" },
  { valor: "CON_FALTANTES", label: "Con faltantes" },
  { valor: "COMPLETA", label: "Completa" },
  { valor: "APROBADA", label: "Aprobada" },
  { valor: "DEVUELTA", label: "Devuelta" },
];

export default function Radicaciones() {
  const { data, isLoading, isError, error, refetch } = useDatos<Radicacion[]>(
    ["radicaciones"],
    listarRadicaciones,
  );
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("TODOS");

  const queryClient = useQueryClient();
  const router = useRouter();
  const sesion = useSesion();
  const contratistas = useDatos<Contratista[]>(["contratistas"], listarContratistas);
  const puedeCrear =
    sesion.data?.roles.some(
      (r) => r === "ADMIN" || r === "TALENTO_HUMANO" || r === "SECRETARIA" || r === "SUPERVISOR",
    ) ?? false;

  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [contratistaId, setContratistaId] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardarRadicacion() {
    if (!contratistaId) {
      toast.error("Selecciona el contratista.");
      return;
    }
    setGuardando(true);
    try {
      const { id, radicado } = await crearRadicacion({ contratistaId });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["radicaciones"] }),
        queryClient.invalidateQueries({ queryKey: ["contratistas"] }),
        queryClient.invalidateQueries({ queryKey: ["kpis"] }),
      ]);
      setNuevoAbierto(false);
      setContratistaId("");
      toast.success(`Radicación ${radicado} creada con el checklist del perfil.`);
      router.push(`/dashboard/radicaciones/${id}`);
    } catch (e) {
      toast.error(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  }

  const disponibles = (contratistas.data ?? []).filter((c) => c.estado !== "INACTIVO");

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (data ?? []).filter((r) => {
      const okBusqueda =
        !q ||
        r.radicado.toLowerCase().includes(q) ||
        r.contratista.toLowerCase().includes(q);
      const okEstado = estado === "TODOS" || r.estado === estado;
      return okBusqueda && okEstado;
    });
  }, [data, busqueda, estado]);

  const columnas: Columna<Radicacion>[] = [
    {
      key: "radicado",
      header: "Radicado",
      minWidth: 160,
      render: (r) => (
        <div>
          <span className="block font-mono font-medium text-slate-800">{r.radicado}</span>
          <span className="block text-xs text-slate-400">{formatDate(r.fecha)}</span>
        </div>
      ),
    },
    {
      key: "contratista",
      header: "Contratista",
      minWidth: 200,
      render: (r) => (
        <div>
          <span className="block font-medium text-slate-700">{r.contratista}</span>
          <span className="mt-1 block">
            <TipoPersonalBadge tipo={r.tipoPersonal} />
          </span>
        </div>
      ),
    },
    {
      key: "estado",
      header: "Estado",
      render: (r) => <EstadoRadicacionBadge estado={r.estado} />,
    },
    {
      key: "docs",
      header: "Documentos",
      align: "right",
      render: (r) => (
        <div className="text-xs">
          <span className="block font-bold text-slate-700">{r.documentosDetectados} detectados</span>
          <span className="block text-slate-400">
            IA {formatPercent(r.confianzaPromedio)} confianza
          </span>
        </div>
      ),
    },
    {
      key: "incidencias",
      header: "Incidencias",
      align: "right",
      render: (r) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          {r.faltantes > 0 && <Badge variant="danger">{r.faltantes} faltan</Badge>}
          {r.vencidos > 0 && <Badge variant="warning">{r.vencidos} vencido</Badge>}
          {r.faltantes === 0 && r.vencidos === 0 && <Badge variant="success">Sin incidencias</Badge>}
        </div>
      ),
    },
    {
      key: "acciones",
      header: "",
      align: "right",
      render: (r) => (
        <Button variant="soft" size="sm" micro asChild>
          <Link href={`/dashboard/radicaciones/${r.id}`}>Revisar</Link>
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Precontractual"
        title="Radicaciones"
        description="Recepción de carpetas escaneadas. La IA hace OCR, clasifica cada documento y lo contrasta con el checklist del tipo de personal."
        actions={
          puedeCrear && (
            <Button onClick={() => setNuevoAbierto(true)}>
              <Plus className="h-4 w-4" /> Nuevo radicado
            </Button>
          )
        }
      />

      <Alert tipo="info" title="Cómo funciona el análisis" className="mb-6">
        La IA <strong>sugiere</strong>: clasifica, detecta faltantes y estima la confianza de cada
        documento. La validación final la hace Talento Humano, y toda corrección queda registrada
        en la auditoría del expediente.
      </Alert>

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por radicado o contratista…"
            aria-label="Buscar radicaciones"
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
          clave={(r) => r.id}
          cargando={isLoading}
          error={isError ? mensajeError(error) : null}
          onReintentar={() => refetch()}
          vacioIcono={FolderOpen}
          vacioTitulo="Sin radicaciones"
          vacioDescripcion="Crea la primera radicación para iniciar el checklist del contratista."
          vacioAccion={
            puedeCrear ? (
              <Button onClick={() => setNuevoAbierto(true)}>
                <Plus className="h-4 w-4" /> Nuevo radicado
              </Button>
            ) : undefined
          }
        />
      </Card>

      <Dialog open={nuevoAbierto} onOpenChange={setNuevoAbierto}>
        <DialogContent
          title="Nuevo radicado"
          description="Se genera el consecutivo y se copia el checklist activo del tipo de personal del contratista."
        >
          <div className="space-y-1.5">
            <Label htmlFor="r-contratista" required>
              Contratista
            </Label>
            <Select
              id="r-contratista"
              value={contratistaId}
              onChange={(e) => setContratistaId(e.target.value)}
            >
              <option value="">Selecciona un contratista…</option>
              {disponibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombres} {c.apellidos} · {c.documento} · {NOMBRE_TIPO[c.tipoPersonal] ?? c.tipoPersonal}
                </option>
              ))}
            </Select>
            {disponibles.length === 0 && !contratistas.isLoading && (
              <p className="text-xs text-amber-600">
                No hay contratistas disponibles. Crea uno primero en Contratistas.
              </p>
            )}
            <p className="text-xs text-slate-400">
              El radicado queda en estado RADICADA y todos los requisitos en pendiente hasta que se
              validen uno por uno.
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setNuevoAbierto(false)} disabled={guardando}>
              Cancelar
            </Button>
            <Button onClick={guardarRadicacion} loading={guardando} disabled={!contratistaId}>
              <Plus className="h-4 w-4" /> Crear radicado
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
