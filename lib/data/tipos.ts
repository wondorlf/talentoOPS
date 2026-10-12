/**
 * Tipos de dominio — espejo de `entregable/db/schema.sql`.
 * Cuando se conecte Prisma, estos tipos se reemplazan por los generados
 * sin tocar la UI (la UI sólo importa desde aquí).
 */

export type Rol =
  | "CONTRATISTA"
  | "SECRETARIA"
  | "TALENTO_HUMANO"
  | "SUPERVISOR"
  | "JURIDICO"
  | "GERENCIA"
  | "ADMIN";

export type TipoPersonal = "MEDICO" | "ASISTENCIAL" | "ADMINISTRATIVO";

export type EstadoContratista =
  | "EN_VERIFICACION"
  | "APROBADO"
  | "RECHAZADO"
  | "INACTIVO";

export type Modalidad = "HORAS" | "ACTIVIDADES" | "MONTO_FIJO";

export type EstadoContrato =
  | "EN_PREPARACION"
  | "EN_EJECUCION"
  | "SUSPENDIDO"
  | "FINALIZADO"
  | "LIQUIDADO";

export type EstadoDocumento =
  | "PENDIENTE"
  | "VALIDADO"
  | "RECHAZADO"
  | "VENCIDO"
  | "ILEGIBLE";

export type EstadoRadicacion =
  | "RADICADA"
  | "EN_ANALISIS_IA"
  | "CON_FALTANTES"
  | "COMPLETA"
  | "APROBADA"
  | "DEVUELTA";

export type EstadoInforme = "BORRADOR" | "EN_REVISION" | "VALIDADO" | "RECHAZADO";

export type EstadoCobro = "BORRADOR" | "RADICADA" | "EN_VALIDACION" | "PAGADA" | "GLOSADA";

export type EstadoActa = "BORRADOR" | "PENDIENTE_FIRMA" | "FIRMADA" | "ANULADA";

export type NivelAlerta = "INFO" | "ADVERTENCIA" | "CRITICA";

export interface Contratista {
  id: string;
  nombres: string;
  apellidos: string;
  documento: string;
  profesion: string;
  especialidad?: string;
  tipoPersonal: TipoPersonal;
  email: string;
  telefono?: string;
  estado: EstadoContratista;
  /** % de la carpeta precontractual completada (0–100) */
  completitud: number;
  documentosFaltantes: number;
  documentosVencidos: number;
  creadoEn: string;
}

export interface Contrato {
  id: string;
  numero: string;
  contratistaId: string;
  contratista: string;
  tipoPersonal: TipoPersonal;
  modalidad: Modalidad;
  estado: EstadoContrato;
  dependencia: string;
  supervisor: string;
  valorMensual: number;
  valorTotal: number;
  inicio: string;
  fin: string;
  /** % de ejecución calculado */
  ejecucion: number;
  actividadesTotal: number;
  actividadesValidadas: number;
}

export interface DocumentoCheck {
  id: string;
  orden: number;
  nombre: string;
  requerido: boolean;
  requiereVencimiento: boolean;
  estado: EstadoDocumento;
  vencimiento?: string;
  /** confianza del clasificador IA (0–100) */
  confianza?: number;
}

export interface Radicacion {
  id: string;
  radicado: string;
  contratistaId: string;
  contratista: string;
  tipoPersonal: TipoPersonal;
  estado: EstadoRadicacion;
  fecha: string;
  documentosDetectados: number;
  confianzaPromedio: number;
  faltantes: number;
  vencidos: number;
  documentos: DocumentoCheck[];
}

export interface Informe {
  id: string;
  numero: string;
  contrato: string;
  contratista: string;
  periodo: string;
  estado: EstadoInforme;
  soportes: number;
  ejecucion: number;
  valor: number;
  fecha: string;
}

export interface CuentaCobro {
  id: string;
  numero: string;
  tipo: "PARCIAL" | "FINAL";
  contrato: string;
  contratista: string;
  periodo: string;
  valor: number;
  estado: EstadoCobro;
  fecha: string;
  ejecucion: number;
}

export interface Acta {
  id: string;
  numero: string;
  contrato: string;
  contratista: string;
  tipo: "PARCIAL" | "FINAL";
  estado: EstadoActa;
  ejecucion: number;
  valor: number;
  fecha: string;
  /** true si el borrador lo generó la IA y aún no se revisa */
  borradorIA: boolean;
}

export interface Alerta {
  id: string;
  nivel: NivelAlerta;
  titulo: string;
  detalle: string;
  fecha: string;
  entidad: string;
  leida: boolean;
}

export interface Kpi {
  label: string;
  valor: string;
  delta?: string;
  deltaTipo?: "positivo" | "negativo" | "neutro";
  detalle: string;
  icono: "contratos" | "alertas" | "actas" | "cobros";
}
