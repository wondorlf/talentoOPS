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

/** Fecha corta: 12/10/2026 */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : CO_DATE.format(d);
}

/** Fecha larga: 12 de octubre de 2026 */
export function formatDateLong(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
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
  const d = value instanceof Date ? value : new Date(value);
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
