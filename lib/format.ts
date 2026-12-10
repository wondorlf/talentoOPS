/**
 * Helpers de formato — EGAN DS §10.
 * Nunca usar toLocaleString()/toLocaleDateString() suelto en componentes.
 */

const CO_DATE = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const CO_DATE_LONG = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const CO_DATETIME = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const CO_MONEY = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const CO_NUMBER = new Intl.NumberFormat("es-CO");

/**
 * Convierte a `Date` respetando las fechas sin hora.
 *
 * `new Date("2026-01-01")` se interpreta como UTC y en Colombia retrocede al
 * 31 de diciembre. Las fechas de contrato, periodo y vencimiento son días
 * completos, así que se construyen en hora local.
 */
function aFecha(value: string | Date): Date {
  if (value instanceof Date) return value;
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (soloFecha) {
    return new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]));
  }
  return new Date(value);
}

/** Fecha corta: 12/10/2026 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = aFecha(value);
  return Number.isNaN(d.getTime()) ? "—" : CO_DATE.format(d);
}

/** Fecha larga: 12 de octubre de 2026 */
export function formatDateLong(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = aFecha(value);
  return Number.isNaN(d.getTime()) ? "—" : CO_DATE_LONG.format(d);
}

/** Fecha y hora: 12/10/2026 08:30 */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : CO_DATETIME.format(d);
}

/** Moneda COP sin decimales: $ 1.234.567 */
export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return CO_MONEY.format(value).replace(/\u00a0/g, " ");
}

/** Número entero con separadores: 1.234 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return CO_NUMBER.format(value);
}

/** Porcentaje: 72 % */
export function formatPercent(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined) return "—";
  return `${value.toFixed(digits).replace(".", ",")} %`;
}

/** Días entre hoy y una fecha futura (negativo = vencido). */
export function daysUntil(value: string | Date | null | undefined): number | null {
  if (!value) return null;
  const d = aFecha(value);
  if (Number.isNaN(d.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export type Semaforo = "VIGENTE" | "POR_VENCER" | "ALERTA" | "VENCIDO" | "SIN_DATO";

/** Clasifica una fecha de vencimiento en semáforo (EGAN DS §2.4). */
export function semaforoDeFecha(value: string | Date | null | undefined): Semaforo {
  const days = daysUntil(value);
  if (days === null) return "SIN_DATO";
  if (days < 0) return "VENCIDO";
  if (days <= 7) return "ALERTA";
  if (days <= 30) return "POR_VENCER";
  return "VIGENTE";
}

/** Tamaño legible: 0,4 KB, 812 KB, 2,3 MB. Nunca muestra "0 KB". */
export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1).replace(".", ",") : Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1).replace(".", ",")} MB`;
}

/** Iniciales para avatares: "Ana María Ríos" → "AR" */
export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

/** Trunca texto manteniendo palabras enteras. */
export function truncar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  return texto.slice(0, max - 1).trimEnd() + "…";
}
