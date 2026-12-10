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

/**
 * Perfiles de personal. Corresponden a los ocho que distingue la lista de
 * chequeo oficial (JU-JU-FOR-01-2.1), no a las tres categorías gruesas: el
 * formato separa los cursos de habilitación por especialidad y un auxiliar de
 * enfermería no lleva los mismos que un médico.
 */
export type TipoPersonal =
  | "MEDICO"
  | "MEDICO_ULTRASONIDO"
  | "PROFESIONAL_ENFERMERIA"
  | "AUXILIAR_ENFERMERIA"
  | "LABORATORIO_CLINICO"
  | "TECNICO_VACUNACION"
  | "ASISTENCIAL"
  | "ADMINISTRATIVO"
  | "CONDUCTOR";

export const NOMBRE_TIPO: Record<TipoPersonal, string> = {
  MEDICO: "Médico",
  MEDICO_ULTRASONIDO: "Médico especialista en imágenes",
  PROFESIONAL_ENFERMERIA: "Profesional de enfermería",
  AUXILIAR_ENFERMERIA: "Auxiliar de enfermería",
  LABORATORIO_CLINICO: "Laboratorio clínico",
  TECNICO_VACUNACION: "Técnico en vacunación",
  ASISTENCIAL: "Personal asistencial",
  ADMINISTRATIVO: "Personal administrativo",
  CONDUCTOR: "Conductor",
};

/**
 * Para navegar y filtrar alcanza con tres familias; los ocho perfiles sólo
 * importan para decidir qué cursos aplican. Los badges usan esta agrupación
 * para no desplegar una lista de ocho colores distintos.
 */
export type GrupoVisual = "MEDICO" | "ASISTENCIAL" | "ADMINISTRATIVO";

export const GRUPO_TIPO: Record<TipoPersonal, GrupoVisual> = {
  MEDICO: "MEDICO",
  MEDICO_ULTRASONIDO: "MEDICO",
  PROFESIONAL_ENFERMERIA: "ASISTENCIAL",
  AUXILIAR_ENFERMERIA: "ASISTENCIAL",
  LABORATORIO_CLINICO: "ASISTENCIAL",
  TECNICO_VACUNACION: "ASISTENCIAL",
  ASISTENCIAL: "ASISTENCIAL",
  ADMINISTRATIVO: "ADMINISTRATIVO",
  CONDUCTOR: "ADMINISTRATIVO",
};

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
  | "ILEGIBLE"
  /**
   * El archivo entró y se guardó, pero no tiene capa de texto: casi siempre un
   * PDF escaneado. No es lo mismo que `ILEGIBLE`, porque el documento no está
   * dañado, está sin procesar, y la acción correcta es procesarlo.
   */
  | "SIN_TEXTO";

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
  /** Dinero ejecutado en los informes no rechazados. */
  valorEjecutado: number;
  inicio: string;
  fin: string;
  /** % de avance económico calculado */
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

/**
 * Un original subido a un contrato (minuta, CDP, RP, póliza, acta de inicio…).
 *
 * `numeroContrato` es lo que el extractor encontró **dentro** del documento, y
 * `vinculoConfirmado` dice si una persona aceptó que ese número corresponde a
 * éste contrato. Mientras no se confirme, el documento queda listado pero sin
 * darse por vinculado: el número detectado es una propuesta, no un hecho.
 */
export interface DocumentoContrato {
  id: string;
  codigo: string | null;
  tipo: string;
  nombreOriginal: string;
  bytes: number;
  estado: EstadoDocumento;
  origenTexto: "NATIVO" | "OCR";
  confianza: number | null;
  numeroContrato: string | null;
  vinculoConfirmado: boolean;
  creadoEn: string;
}

/** Detalle de un contrato para su pantalla, con los originales cargados. */
export interface ContratoDetalle extends Contrato {
  objeto: string;
  nitContratante: string | null;
  cdp: string | null;
  rp: string | null;
  rubro: string | null;
  basePeriodo: string;
  horasContratadas: number | null;
  valorHora: number | null;
  valorAnticipo: number | null;
  documentos: DocumentoContrato[];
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

/** Un requisito del checklist tal como está guardado en la base. */
export interface ItemChecklistDb {
  id: string;
  orden: number;
  referencia: string | null;
  seccion: "REQUISITOS_MINIMOS" | "DOCUMENTOS_CONTRACTUALES" | "POR_ADICION";
  nombre: string;
  codigo: string;
  obligatorio: boolean;
  requiereVencimiento: boolean;
  vigenciaMeses: number | null;
  aplicaA: string | null;
  resultadoEsperado: string | null;
}

/** Checklist activo de un tipo de personal, con sus requisitos. */
export interface ChecklistPersonal {
  checklistId: string;
  tipo: TipoPersonal;
  tipoNombre: string;
  nombre: string;
  version: number;
  items: ItemChecklistDb[];
}

/** Usuario del sistema con sus roles reales, para la administración. */
export interface UsuarioLista {
  id: string;
  nombre: string;
  email: string;
  roles: Rol[];
  activo: boolean;
}

export interface Informe {
  id: string;
  numero: string;
  contrato: string;
  contratistaId: string;
  contratista: string;
  periodo: string;
  estado: EstadoInforme;
  soportes: number;
  ejecucion: number;
  valor: number;
  fecha: string;
}

/** Anexo cargado a un informe mensual (actas, planillas, evidencias…). */
export interface SoporteInforme {
  id: string;
  descripcion: string;
  nombreArchivo: string;
  bytes?: number;
  fechaActividad?: string;
  iaValidado: "PENDIENTE" | "COHERENTE" | "INCONSISTENTE";
  confianza?: number;
  creadoEn: string;
  actualizadoEn: string;
}

/** Informe con sus datos editables y la lista de anexos. */
export interface InformeDetalle extends Informe {
  contratoId: string;
  tipo: "PARCIAL" | "FINAL";
  periodoISO: string;
  fechaDesde?: string;
  fechaHasta?: string;
  horasCertificadas?: number;
  valorPagado?: number;
  rp: string | null;
  rubro: string | null;
  descripcion: string;
  soportesDetalle: SoporteInforme[];
}

export interface CuentaCobro {
  id: string;
  numero: string;
  tipo: "PARCIAL" | "FINAL";
  contrato: string;
  contratistaId: string;
  contratista: string;
  periodo: string;
  valor: number;
  estado: EstadoCobro;
  fecha: string;
  ejecucion: number;
  /** Ya tiene acta de supervisión: impide generar una segunda. */
  tieneActa: boolean;
}

export interface Acta {
  id: string;
  numero: string;
  contrato: string;
  contratistaId: string;
  contratista: string;
  tipo: "PARCIAL" | "FINAL";
  estado: EstadoActa;
  ejecucion: number;
  valor: number;
  fecha: string;
  /** true si el borrador lo generó la IA y aún no se revisa */
  borradorIA: boolean;
}

/** Un original del expediente del contratista (hoja de vida, cédula, títulos…). */
export interface DocumentoExpediente {
  id: string;
  /** Código crudo del catálogo (`HOJA_DE_VIDA`, `CEDULA`, `RETHUS`…). */
  codigo: string;
  /** Nombre legible para la pantalla. */
  nombre: string;
  estado: EstadoDocumento;
  vencimiento?: string;
  confianza?: number;
  nombreArchivo?: string;
  bytes?: number;
  creadoEn: string;
}

/**
 * Expediente completo de un contratista: responde "¿quién es esta persona y
 * qué ha ejecutado?" sin obligar a saltar entre módulos.
 *
 * `documentos` son los originales cargados; `radicaciones` trae el checklist
 * que la IA clasificó en cada carpeta, que es donde vive el detalle de la hoja
 * de vida y de los requisitos faltantes.
 */
export interface ExpedienteContratista {
  contratista: Contratista;
  documentos: DocumentoExpediente[];
  radicaciones: Radicacion[];
  contratos: Contrato[];
  informes: Informe[];
  cuentas: CuentaCobro[];
  actas: Acta[];
}

export interface Alerta {
  id: string;
  tipo: string;
  severidad: SeveridadAlerta;
  titulo: string;
  detalle: string;
  fecha: string;
  /** Etiqueta legible: "CONTRATISTA #3". */
  entidad: string;
  /** Tipo real y su identificador, para poder abrir el registro. */
  entidadTipo: string | null;
  entidadId: string | null;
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
