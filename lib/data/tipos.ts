/**
 * DTO de dominio que consume la UI.
 *
 * Su forma es de **presentación**, no de base de datos: los identificadores son
 * `string` (viajan por URL) y los campos denormalizados (`contratista`,
 * `ejecucion`, `documentosFaltantes`) los calcula el repositorio.
 *
 * La traducción desde MariaDB vive en `lib/data/repositorio.ts`; estos tipos no
 * dependen de Prisma, de modo que cambiar la capa de persistencia no toca la UI.
 *
 * Los valores de los enums son los mismos que los ENUM del DDL
 * (`entregable/db/schema.sql`) y de `prisma/schema.prisma`.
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
  | "BORRADOR"
  | "EN_EJECUCION"
  | "SUSPENDIDO"
  | "TERMINADO"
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

export type EstadoInforme =
  | "BORRADOR"
  | "RADICADO"
  | "EN_REVISION"
  | "VALIDADO"
  | "RECHAZADO";

export type EstadoCobro =
  | "GENERADA"
  | "EN_REVISION"
  | "APROBADA_SUPERVISOR"
  | "VALIDADA"
  | "PAGADA"
  | "RECHAZADA";

export type EstadoActa =
  | "BORRADOR"
  | "GENERADA_IA"
  | "EN_REVISION"
  | "FIRMADA"
  | "ARCHIVADA";

export type SeveridadAlerta = "INFO" | "MEDIA" | "ALTA";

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
  severidad: SeveridadAlerta;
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
