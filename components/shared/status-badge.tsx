import { Badge, type BadgeProps } from "@/components/ui/badge";
import { GRUPO_TIPO, type TipoPersonal } from "@/lib/data/tipos";
import type {
  EstadoActa,
  EstadoCobro,
  EstadoContratista,
  EstadoContrato,
  EstadoInforme,
  EstadoRadicacion,
} from "@/lib/data/tipos";

type Mapa = Record<string, { label: string; variant: NonNullable<BadgeProps["variant"]> }>;

/** Todos los estados de dominio → badge. Si un estado no está, se cae a `neutral`. */

const CONTRATISTA: Mapa = {
  EN_VERIFICACION: { label: "En verificación", variant: "warning" },
  APROBADO: { label: "Aprobado", variant: "success" },
  RECHAZADO: { label: "Rechazado", variant: "danger" },
  INACTIVO: { label: "Inactivo", variant: "neutral" },
};

const CONTRATO: Mapa = {
  BORRADOR: { label: "Borrador", variant: "neutral" },
  EN_EJECUCION: { label: "En ejecución", variant: "info" },
  SUSPENDIDO: { label: "Suspendido", variant: "orange" },
  TERMINADO: { label: "Terminado", variant: "warning" },
  LIQUIDADO: { label: "Liquidado", variant: "success" },
};

const RADICACION: Mapa = {
  RADICADA: { label: "Radicada", variant: "neutral" },
  EN_ANALISIS_IA: { label: "Analizando con IA", variant: "violet" },
  CON_FALTANTES: { label: "Con faltantes", variant: "danger" },
  COMPLETA: { label: "Completa", variant: "success" },
  APROBADA: { label: "Aprobada", variant: "success" },
  DEVUELTA: { label: "Devuelta", variant: "warning" },
};

const INFORME: Mapa = {
  BORRADOR: { label: "Borrador", variant: "neutral" },
  RADICADO: { label: "Radicado", variant: "info" },
  EN_REVISION: { label: "En revisión", variant: "warning" },
  VALIDADO: { label: "Validado", variant: "success" },
  RECHAZADO: { label: "Rechazado", variant: "danger" },
};

// El ciclo del cobro del DDL: se genera, se revisa, aprueba el supervisor,
// la valida talento humano y finalmente se paga. RECHAZADA cubre la glosa.
const COBRO: Mapa = {
  GENERADA: { label: "Generada", variant: "neutral" },
  EN_REVISION: { label: "En revisión", variant: "warning" },
  APROBADA_SUPERVISOR: { label: "Aprobada por supervisor", variant: "info" },
  VALIDADA: { label: "Validada", variant: "info" },
  PAGADA: { label: "Pagada", variant: "success" },
  RECHAZADA: { label: "Rechazada / glosada", variant: "danger" },
};

const ACTA: Mapa = {
  BORRADOR: { label: "Borrador", variant: "neutral" },
  GENERADA_IA: { label: "Generada por IA", variant: "violet" },
  EN_REVISION: { label: "En revisión", variant: "warning" },
  FIRMADA: { label: "Firmada", variant: "success" },
  ARCHIVADA: { label: "Archivada", variant: "neutral" },
};

function resolver(estado: string, mapa: Mapa) {
  return mapa[estado] ?? { label: estado, variant: "neutral" as const };
}

export function EstadoContratistaBadge({ estado }: { estado: EstadoContratista }) {
  const { label, variant } = resolver(estado, CONTRATISTA);
  return <Badge variant={variant}>{label}</Badge>;
}

export function EstadoContratoBadge({ estado }: { estado: EstadoContrato }) {
  const { label, variant } = resolver(estado, CONTRATO);
  return <Badge variant={variant}>{label}</Badge>;
}

export function EstadoRadicacionBadge({ estado }: { estado: EstadoRadicacion }) {
  const { label, variant } = resolver(estado, RADICACION);
  return <Badge variant={variant}>{label}</Badge>;
}

export function EstadoInformeBadge({ estado }: { estado: EstadoInforme }) {
  const { label, variant } = resolver(estado, INFORME);
  return <Badge variant={variant}>{label}</Badge>;
}

export function EstadoCobroBadge({ estado }: { estado: EstadoCobro }) {
  const { label, variant } = resolver(estado, COBRO);
  return <Badge variant={variant}>{label}</Badge>;
}

export function EstadoActaBadge({ estado }: { estado: EstadoActa }) {
  const { label, variant } = resolver(estado, ACTA);
  return <Badge variant={variant}>{label}</Badge>;
}

/** Badge de modalidad de contrato: categoría, no estado → tono violeta/sky. */
export function ModalidadBadge({ modalidad }: { modalidad: string }) {
  const label =
    modalidad === "HORAS" ? "Por horas" : modalidad === "ACTIVIDADES" ? "Por actividades" : "Monto fijo";
  return <Badge variant="violet">{label}</Badge>;
}

/** Badge de tipo de personal. Los nueve perfiles se agrupan en tres tonos. */
export function TipoPersonalBadge({ tipo }: { tipo: string }) {
  const clave = (tipo in GRUPO_TIPO ? tipo : "ASISTENCIAL") as TipoPersonal;
  const grupo = GRUPO_TIPO[clave];
  const label = grupo === "MEDICO" ? "Médico" : grupo === "ASISTENCIAL" ? "Asistencial" : "Administrativo";
  const variant = grupo === "MEDICO" ? "info" : grupo === "ASISTENCIAL" ? "success" : "neutral";
  return <Badge variant={variant} size="sm">{label}</Badge>;
}
