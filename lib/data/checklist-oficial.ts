/**
 * Lista de chequeo oficial del hospital.
 *
 * Fuente: **JU-JU-FOR-01-2.1, versión 13, aprobada el 20/05/2026** —
 * "Procedimiento contratación - selección y vinculación de personal /
 * Formato lista de chequeo requisitos mínimos de contratación persona
 * natural", refrendada por el Acta Comité Institucional de Gestión y
 * Desempeño No. 05 del 20 de mayo de 2026.
 *
 * Se transcribe tal cual, conservando la numeración del formato impreso en
 * `referencia` (eso es lo que se muestra y lo que permite corresponder cada
 * fila con el documento en papel). `orden` es sólo la clave de ordenamiento
 * y se asigna al componer la lista del perfil.
 *
 * El formato no trae una fila por cada documento agrupado bajo un mismo
 * número (el ítem 1 junta siete documentos, el 16 agrupa cursos por
 * especialidad). Aquí cada requisito verificable es una fila propia y
 * `referencia` usa la sub-letra que le corresponde: `1.a`…`1.g`,
 * `16.1.a`…`16.1.c`, `17.a`…`17.f`.
 *
 * La sección 16 se resuelve como **matriz**: cada tipo de personal hereda
 * sólo los grupos de cursos que le aplican, en vez de duplicar la lista
 * completa por especialidad.
 */

export type Seccion = "REQUISITOS_MINIMOS" | "DOCUMENTOS_CONTRACTUALES" | "POR_ADICION";

export interface ItemChecklist {
  /** Clave de ordenamiento; se asigna al componer la lista del perfil. */
  orden: number;
  /** Número en el formato oficial impreso (`"16.3.b"`). */
  referencia: string;
  seccion: Seccion;
  nombre: string;
  /** Clasificador que espera el motor de documentos; `NO_APLICA` en ítems de proceso. */
  codigo: string;
  obligatorio: boolean;
  requiereVencimiento: boolean;
  /** Vigencia declarada en el documento, en meses. Vacío cuando no vence. */
  vigenciaMeses?: number;
  /** Alcance que trae el formato original. */
  aplicaA?: string;
  /** En ítems de proceso, qué se comprueba en vez de qué documento se carga. */
  resultadoEsperado?: string;
}

const v2 = 24; // "vigencia máxima 2 años"
const v3 = 36; // "vigencia máxima 3 años"

type Base = Omit<ItemChecklist, "orden">;

/* ------------------------------------------------------------------ */
/* Ítems 1 a 15 — requisitos mínimos, antes de la sección de cursos     */
/* ------------------------------------------------------------------ */

const ANTES_DE_CURSOS: Base[] = [
  // El ítem 1 del formato agrupa siete documentos emitidos por el área de
  // contratación; se separan para poder verificarlos de uno en uno.
  {
    referencia: "1.a", seccion: "REQUISITOS_MINIMOS",
    nombre: "Certificación jefe de personal: inexistencia o insuficiencia del recurso humano",
    codigo: "CERTIFICACION_RECURSO_HUMANO", obligatorio: true, requiereVencimiento: false,
  },
  {
    referencia: "1.b", seccion: "REQUISITOS_MINIMOS", nombre: "Certificación del Plan Anual de Adquisiciones",
    codigo: "PLAN_ANUAL_ADQUISICIONES", obligatorio: true, requiereVencimiento: false,
  },
  { referencia: "1.c", seccion: "REQUISITOS_MINIMOS", nombre: "Estudio previo", codigo: "ESTUDIO_PREVIO", obligatorio: true, requiereVencimiento: false },
  { referencia: "1.d", seccion: "REQUISITOS_MINIMOS", nombre: "Matriz de riesgos", codigo: "MATRIZ_RIESGOS", obligatorio: true, requiereVencimiento: false },
  { referencia: "1.e", seccion: "REQUISITOS_MINIMOS", nombre: "Certificado de disponibilidad presupuestal (CDP)", codigo: "CDP", obligatorio: true, requiereVencimiento: false },
  { referencia: "1.f", seccion: "REQUISITOS_MINIMOS", nombre: "Carta de invitación con recibido", codigo: "CARTA_INVITACION", obligatorio: true, requiereVencimiento: false },
  { referencia: "1.g", seccion: "REQUISITOS_MINIMOS", nombre: "Carta de presentación de propuesta", codigo: "CARTA_PROPUESTA", obligatorio: true, requiereVencimiento: false },

  { referencia: "2", seccion: "REQUISITOS_MINIMOS", nombre: "Formato único hoja de vida Función Pública (SIGEP)", codigo: "HOJA_DE_VIDA_SIGEP", obligatorio: true, requiereVencimiento: false },
  { referencia: "3", seccion: "REQUISITOS_MINIMOS", nombre: "Declaración de bienes y rentas", codigo: "DECLARACION_BIENES", obligatorio: true, requiereVencimiento: false },
  { referencia: "4", seccion: "REQUISITOS_MINIMOS", nombre: "Declaración de conflicto o no conflicto de intereses", codigo: "DECLARACION_CONFLICTO", obligatorio: true, requiereVencimiento: false },
  { referencia: "5", seccion: "REQUISITOS_MINIMOS", nombre: "Certificación de inhabilidades e incompatibilidades", codigo: "INHABILIDADES", obligatorio: true, requiereVencimiento: false },
  { referencia: "6", seccion: "REQUISITOS_MINIMOS", nombre: "Documento de identidad", codigo: "CEDULA", obligatorio: true, requiereVencimiento: false },
  { referencia: "7", seccion: "REQUISITOS_MINIMOS", nombre: "Formato compromiso de confidencialidad", codigo: "CONFIDENCIALIDAD", obligatorio: true, requiereVencimiento: false },
  { referencia: "8", seccion: "REQUISITOS_MINIMOS", nombre: "Compromiso anticorrupción", codigo: "COMPROMISO_ANTICORRUPCION", obligatorio: true, requiereVencimiento: false },
  {
    referencia: "9", seccion: "REQUISITOS_MINIMOS",
    nombre: "Formato de autorización de tratamiento y protección de datos personales",
    codigo: "AUTORIZACION_DATOS", obligatorio: true, requiereVencimiento: false, aplicaA: "Ley 1581 de 2012",
  },
  { referencia: "10", seccion: "REQUISITOS_MINIMOS", nombre: "Registro Único Tributario (RUT)", codigo: "RUT", obligatorio: true, requiereVencimiento: false },
  { referencia: "11", seccion: "REQUISITOS_MINIMOS", nombre: "Libreta militar y/o certificado de inscripción", codigo: "LIBRETA_MILITAR", obligatorio: true, requiereVencimiento: false },
  { referencia: "12", seccion: "REQUISITOS_MINIMOS", nombre: "Copia de diploma y/o acta de grado y certificaciones de estudio", codigo: "DIPLOMA", obligatorio: true, requiereVencimiento: false },
  { referencia: "13", seccion: "REQUISITOS_MINIMOS", nombre: "Tarjeta profesional / matrícula profesional", codigo: "TARJETA_PROFESIONAL", obligatorio: true, requiereVencimiento: false },
  {
    referencia: "14", seccion: "REQUISITOS_MINIMOS",
    nombre: "Resolución de convalidación del Ministerio de Educación Nacional",
    codigo: "CONVALIDACION_EXTRANJERO", obligatorio: false, requiereVencimiento: false,
    aplicaA: "Sólo títulos o certificados obtenidos en el extranjero por personal asistencial",
  },
  { referencia: "15", seccion: "REQUISITOS_MINIMOS", nombre: "Experiencia", codigo: "EXPERIENCIA", obligatorio: true, requiereVencimiento: false },
];

/* ------------------------------------------------------------------ */
/* Ítems 18 a 36 — después de cursos y vacunas                         */
/* ------------------------------------------------------------------ */

const DESPUES_DE_CURSOS: Base[] = [
  {
    referencia: "18", seccion: "REQUISITOS_MINIMOS",
    nombre: "Certificación de registro ante Secretaría de Salud y/o RETHUS",
    codigo: "RETHUS", obligatorio: true, requiereVencimiento: false, aplicaA: "Sólo servicios misionales",
  },
  { referencia: "19", seccion: "REQUISITOS_MINIMOS", nombre: "Antecedentes disciplinarios - Procuraduría", codigo: "ANTECEDENTES_PROCURADURIA", obligatorio: true, requiereVencimiento: false },
  { referencia: "20", seccion: "REQUISITOS_MINIMOS", nombre: "Antecedentes fiscales - Contraloría", codigo: "ANTECEDENTES_CONTRALORIA", obligatorio: true, requiereVencimiento: false },
  { referencia: "21", seccion: "REQUISITOS_MINIMOS", nombre: "Antecedentes judiciales - Policía Nacional", codigo: "ANTECEDENTES_JUDICIALES", obligatorio: true, requiereVencimiento: false },
  { referencia: "22", seccion: "REQUISITOS_MINIMOS", nombre: "Medidas correctivas - Policía Nacional", codigo: "MEDIDAS_CORRECTIVAS", obligatorio: true, requiereVencimiento: false },
  {
    referencia: "23", seccion: "REQUISITOS_MINIMOS",
    nombre: "Certificado de no inscripción en el REDAM o paz y salvo como no deudor alimentario moroso",
    codigo: "REDAM", obligatorio: true, requiereVencimiento: false,
  },
  {
    referencia: "24", seccion: "REQUISITOS_MINIMOS",
    nombre: "Certificado de no registro de inhabilidades por delitos sexuales contra menores de 18 años",
    codigo: "DELITOS_SEXUALES", obligatorio: true, requiereVencimiento: false,
  },
  { referencia: "25", seccion: "REQUISITOS_MINIMOS", nombre: "Certificación de afiliación a pensión", codigo: "AFILIACION_PENSION", obligatorio: true, requiereVencimiento: false },
  { referencia: "26", seccion: "REQUISITOS_MINIMOS", nombre: "Certificación de afiliación a salud", codigo: "AFILIACION_SALUD", obligatorio: true, requiereVencimiento: false },
  {
    // No vence: es un registro por periodo, no un documento con fecha de caducidad.
    referencia: "27", seccion: "REQUISITOS_MINIMOS", nombre: "Planilla de pago de seguridad social",
    codigo: "SEGURIDAD_SOCIAL", obligatorio: true, requiereVencimiento: false, aplicaA: "Cada periodo de pago",
  },
  { referencia: "28", seccion: "REQUISITOS_MINIMOS", nombre: "Examen pre-ocupacional", codigo: "EXAMEN_PREOCUPACIONAL", obligatorio: true, requiereVencimiento: true, vigenciaMeses: v2 },
  { referencia: "29", seccion: "REQUISITOS_MINIMOS", nombre: "Certificación de idoneidad", codigo: "IDONEIDAD", obligatorio: true, requiereVencimiento: false },

  // Ítems 30 a 36: etapas del proceso de selección, no documentos que entregue
  // el contratista. Se comprueban en su lugar.
  { referencia: "30", seccion: "REQUISITOS_MINIMOS", nombre: "Convocatoria", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Publicada en el medio oficial cuando aplique" },
  { referencia: "31", seccion: "REQUISITOS_MINIMOS", nombre: "Pliegos de condiciones", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Aprobados por el comité" },
  { referencia: "32", seccion: "REQUISITOS_MINIMOS", nombre: "Adenda(s)", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Firmada cuando haya modificación" },
  { referencia: "33", seccion: "REQUISITOS_MINIMOS", nombre: "Recepción de ofertas", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Acta de recepción radicada" },
  { referencia: "34", seccion: "REQUISITOS_MINIMOS", nombre: "Designación de comité evaluador", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Resolución de designación firmada" },
  { referencia: "35", seccion: "REQUISITOS_MINIMOS", nombre: "Evaluación", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Matriz de evaluación diligenciada" },
  { referencia: "36", seccion: "REQUISITOS_MINIMOS", nombre: "Adjudicación", codigo: "NO_APLICA", obligatorio: false, requiereVencimiento: false, resultadoEsperado: "Acta de adjudicación" },
];

/* ------------------------------------------------------------------ */
/* Sección 16 — cursos requisito de habilitación, por perfil           */
/* ------------------------------------------------------------------ */

interface Curso {
  referencia: string;
  nombre: string;
  vigenciaMeses?: number;
}

const GRUPOS_CURSOS = {
  /** 16.1 — todo el personal asistencial */
  ASISTENCIAL_BASICO: [
    { referencia: "16.1.a", nombre: "Certificación curso de violencia sexual", vigenciaMeses: v2 },
    { referencia: "16.1.b", nombre: "Certificación en seguridad del paciente", vigenciaMeses: v2 },
    { referencia: "16.1.c", nombre: "Certificación en precauciones básicas: higiene de manos (OPS)", vigenciaMeses: v3 },
  ],
  /** 16.2 — asistencial y administrativo */
  ASISTENCIAL_ADMINISTRATIVO: [
    { referencia: "16.2.a", nombre: "Certificación IAMII", vigenciaMeses: v2 },
    { referencia: "16.2.b", nombre: "Certificación en humanización del servicio", vigenciaMeses: v2 },
  ],
  /** 16.3 — personal médico */
  MEDICO: [
    { referencia: "16.3.a", nombre: "Certificación de aprobación de competencias esenciales para el cuidado del donante (Instituto Nacional de Salud)", vigenciaMeses: v2 },
    { referencia: "16.3.b", nombre: "Certificación en diagnóstico y manejo clínico del dengue (OPS)", vigenciaMeses: v3 },
    { referencia: "16.3.c", nombre: "Certificación en manejo del dolor y cuidado paliativo", vigenciaMeses: v2 },
    { referencia: "16.3.d", nombre: "Certificado de correcto llenado del certificado de defunción" },
  ],
  /** 16.4 — personal médico y profesionales en enfermería */
  MEDICO_ENFERMERIA: [
    { referencia: "16.4.a", nombre: "Certificación soporte vital avanzado (ACLS)", vigenciaMeses: v2 },
    { referencia: "16.4.b", nombre: "Certificación AIEPI", vigenciaMeses: v2 },
  ],
  /** 16.5 — personal profesional de enfermería */
  ENFERMERIA_PROFESIONAL: [
    { referencia: "16.5.a", nombre: "Certificación en toma de citologías, inserción y retiro de DIU, inserción y retiro de implante subdérmico" },
  ],
  /** 16.6 — médico, profesionales y auxiliares de enfermería */
  TRIADA_CLINICA: [
    { referencia: "16.6.a", nombre: "Certificación de atención a víctimas de ataque con agentes químicos", vigenciaMeses: v2 },
    { referencia: "16.6.b", nombre: "Certificación en gestión del duelo", vigenciaMeses: v2 },
  ],
  /** 16.7 — personal auxiliar de enfermería */
  AUXILIAR_ENFERMERIA: [
    { referencia: "16.7.a", nombre: "Curso soporte vital básico (BLS)", vigenciaMeses: v2 },
    { referencia: "16.7.b", nombre: "Fotografía tipo documento (fondo blanco, 3x4)" },
  ],
  /** 16.8 — laboratorio clínico */
  LABORATORIO: [
    { referencia: "16.8.a", nombre: "Certificación en toma de muestras" },
    { referencia: "16.8.b", nombre: "Certificación en diagnóstico y manejo clínico del dengue (OPS)", vigenciaMeses: v3 },
  ],
  /** 16.9 — personal de vacunación */
  VACUNACION: [
    { referencia: "16.9.a", nombre: "Certificación en administración de inmunobiológicos" },
  ],
  /** 16.10 — médico especialista en imágenes diagnósticas por ultrasonido */
  ULTRASONIDO: [
    { referencia: "16.10.a", nombre: "Certificado de conocimientos en manejo e interpretación del espectro electromagnético, ultrasonido y radiaciones ionizantes" },
  ],
  /** 16.11 — conductores */
  CONDUCTOR: [
    { referencia: "16.11.a", nombre: "Licencia de conducción (C1 o C2)" },
    { referencia: "16.11.b", nombre: "Primeros auxilios mínimo 20 horas" },
    { referencia: "16.11.c", nombre: "Manejo defensivo" },
    { referencia: "16.11.d", nombre: "Examen de coordinación motriz y psicológica" },
  ],
} satisfies Record<string, Curso[]>;

/** 17 — carné de vacunación. El listado cambia según el grupo. */
const VACUNACIONES = {
  ASISTENCIAL: [
    { referencia: "17.a", nombre: "Carné de vacunación: COVID-19" },
    { referencia: "17.b", nombre: "Carné de vacunación: influenza (esquema anual)", vigenciaMeses: 12 },
    { referencia: "17.c", nombre: "Carné de vacunación: fiebre amarilla" },
    { referencia: "17.d", nombre: "Carné de vacunación: SR / triple viral" },
    { referencia: "17.e", nombre: "Carné de vacunación: Td / Tdap" },
    { referencia: "17.f", nombre: "Carné de vacunación: hepatitis B" },
  ],
  ADMINISTRATIVO: [
    { referencia: "17.1.a", nombre: "Carné de vacunación: COVID-19" },
    { referencia: "17.1.b", nombre: "Carné de vacunación: influenza (esquema anual)", vigenciaMeses: 12 },
    { referencia: "17.1.c", nombre: "Carné de vacunación: fiebre amarilla" },
    { referencia: "17.1.d", nombre: "Carné de vacunación: Td / Tdap" },
    { referencia: "17.1.e", nombre: "Carné de vacunación: hepatitis B" },
  ],
} satisfies Record<string, Curso[]>;

/* ------------------------------------------------------------------ */
/* Ítems 1 a 11 — documentos contractuales                             */
/* ------------------------------------------------------------------ */

const CONTRACTUALES: Base[] = [
  { referencia: "C.1", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Minuta del contrato", codigo: "MINUTA", obligatorio: true, requiereVencimiento: false },
  { referencia: "C.2", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Registro Presupuestal (RP)", codigo: "RP", obligatorio: true, requiereVencimiento: false },
  { referencia: "C.3", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Pago de impuestos municipales", codigo: "IMPUESTOS_MUNICIPALES", obligatorio: false, requiereVencimiento: false, aplicaA: "Cuando aplique" },
  { referencia: "C.4", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Pólizas según actividad a prestar (cumplimiento, responsabilidad civil)", codigo: "POLIZA", obligatorio: true, requiereVencimiento: true, vigenciaMeses: 12 },
  { referencia: "C.5", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Actas de aprobación de pólizas", codigo: "APROBACION_POLIZA", obligatorio: true, requiereVencimiento: false },
  { referencia: "C.6", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Delegación de supervisión", codigo: "DELEGACION_SUPERVISION", obligatorio: true, requiereVencimiento: false },
  { referencia: "C.7", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Acta de inicio", codigo: "ACTA_INICIO", obligatorio: true, requiereVencimiento: false },
  { referencia: "C.8", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Certificado de afiliación ARL", codigo: "ARL", obligatorio: true, requiereVencimiento: true, vigenciaMeses: 12 },
  { referencia: "C.9", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Formato de inducción general y re-inducción por cargo", codigo: "INDUCCION", obligatorio: true, requiereVencimiento: false },
  {
    referencia: "C.10", seccion: "DOCUMENTOS_CONTRACTUALES",
    nombre: "Informes de actividades, seguridad social y comprobante de pago",
    codigo: "INFORME_MENSUAL", obligatorio: true, requiereVencimiento: false, aplicaA: "Cada periodo de facturación",
  },
  { referencia: "C.11", seccion: "DOCUMENTOS_CONTRACTUALES", nombre: "Paz y salvo", codigo: "PAZ_Y_SALVO", obligatorio: true, requiereVencimiento: false },
];

/* ------------------------------------------------------------------ */
/* Ítems 12 a 22 — documentos por adición en valor y/o tiempo           */
/* ------------------------------------------------------------------ */

const POR_ADICION: Base[] = [
  { referencia: "A.12", seccion: "POR_ADICION", nombre: "Oficio de solicitud de adicional", codigo: "SOLICITUD_ADICION", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.13", seccion: "POR_ADICION", nombre: "Acta de comité o concepto favorable del supervisor", codigo: "CONCEPTO_ADICION", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.14", seccion: "POR_ADICION", nombre: "Certificado de disponibilidad presupuestal (CDP)", codigo: "CDP_ADICION", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.15", seccion: "POR_ADICION", nombre: "Minuta del contrato de adicional o prórroga", codigo: "MINUTA_ADICION", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.16", seccion: "POR_ADICION", nombre: "Registro Presupuestal (RP)", codigo: "RP_ADICION", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.17", seccion: "POR_ADICION", nombre: "Pago de impuestos municipales", codigo: "IMPUESTOS_MUNICIPALES", obligatorio: false, requiereVencimiento: false, aplicaA: "Cuando aplique" },
  { referencia: "A.18", seccion: "POR_ADICION", nombre: "Renovación de pólizas (cumplimiento, responsabilidad civil)", codigo: "POLIZA", obligatorio: true, requiereVencimiento: true, vigenciaMeses: 12 },
  { referencia: "A.19", seccion: "POR_ADICION", nombre: "Actas de aprobación de pólizas", codigo: "APROBACION_POLIZA", obligatorio: true, requiereVencimiento: false },
  { referencia: "A.20", seccion: "POR_ADICION", nombre: "Certificado de afiliación ARL", codigo: "ARL", obligatorio: true, requiereVencimiento: true, vigenciaMeses: 12 },
  {
    referencia: "A.21", seccion: "POR_ADICION",
    nombre: "Informes de actividades, acta de liquidación o terminación, seguridad social y comprobante de pago",
    codigo: "INFORME_MENSUAL", obligatorio: true, requiereVencimiento: false,
  },
  { referencia: "A.22", seccion: "POR_ADICION", nombre: "Paz y salvo", codigo: "PAZ_Y_SALVO", obligatorio: true, requiereVencimiento: false },
];

/* ------------------------------------------------------------------ */
/* Perfiles de personal y su matriz de cursos                           */
/* ------------------------------------------------------------------ */

type ClaveGrupo = keyof typeof GRUPOS_CURSOS;
type ClaveVacuna = keyof typeof VACUNACIONES;

export interface PerfilPersonal {
  codigo: string;
  nombre: string;
  descripcion: string;
  grupo: string;
  requiereRethus: boolean;
  /** Grupos de la sección 16 que aplican a este perfil. */
  cursos: ClaveGrupo[];
  vacunas: ClaveVacuna;
}

/**
 * Los ocho perfiles que distingue la lista de chequeo. El documento agrupa
 * por especialidad porque los cursos de habilitación no son iguales para un
 * médico que para un auxiliar de enfermería.
 */
export const PERFILES: PerfilPersonal[] = [
  {
    codigo: "MEDICO",
    nombre: "Médico",
    descripcion: "Médicos generales contratados por OPS.",
    grupo: "MEDICO",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "MEDICO", "MEDICO_ENFERMERIA", "TRIADA_CLINICA"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "MEDICO_ULTRASONIDO",
    nombre: "Médico especialista en imágenes diagnósticas",
    descripcion: "Médico especialista que realiza imágenes diagnósticas por ultrasonido.",
    grupo: "MEDICO",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "MEDICO", "MEDICO_ENFERMERIA", "TRIADA_CLINICA", "ULTRASONIDO"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "PROFESIONAL_ENFERMERIA",
    nombre: "Profesional de enfermería",
    descripcion: "Profesionales en enfermería contratados por OPS.",
    grupo: "ENFERMERIA",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "MEDICO_ENFERMERIA", "ENFERMERIA_PROFESIONAL", "TRIADA_CLINICA"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "AUXILIAR_ENFERMERIA",
    nombre: "Auxiliar de enfermería",
    descripcion: "Auxiliares de enfermería y técnicos en servicios de salud.",
    grupo: "AUXILIAR_ENFERMERIA",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "TRIADA_CLINICA", "AUXILIAR_ENFERMERIA"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "LABORATORIO_CLINICO",
    nombre: "Personal de laboratorio clínico",
    descripcion: "Profesionales en bacteriología y auxiliares de enfermería del laboratorio.",
    grupo: "LABORATORIO",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "LABORATORIO"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "TECNICO_VACUNACION",
    nombre: "Personal de vacunación",
    descripcion: "Técnicos que administran inmunobiológicos.",
    grupo: "VACUNACION",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO", "VACUNACION"],
    vacunas: "ASISTENCIAL",
  },
  {
    // El formato habla de "todo el personal asistencial" sin agruparlo en un
    // 16.x propio: cobija los oficios asistenciales que no tienen curso de
    // habilitación específico (tecnólogos médicos, fisioterapeutas, nutrición).
    // Sin este perfil habría que forzarlos a una especialidad que no es la
    // suya y pedirle cursos que no les aplican.
    codigo: "ASISTENCIAL",
    nombre: "Personal asistencial",
    descripcion: "Oficios asistenciales sin grupo de habilitación propio.",
    grupo: "PROFESIONAL",
    requiereRethus: true,
    cursos: ["ASISTENCIAL_BASICO", "ASISTENCIAL_ADMINISTRATIVO"],
    vacunas: "ASISTENCIAL",
  },
  {
    codigo: "ADMINISTRATIVO",
    nombre: "Personal profesional administrativo",
    descripcion: "Profesionales administrativos, contables y de sistemas.",
    grupo: "ADMINISTRATIVO",
    requiereRethus: false,
    cursos: ["ASISTENCIAL_ADMINISTRATIVO"],
    vacunas: "ADMINISTRATIVO",
  },
  {
    codigo: "CONDUCTOR",
    nombre: "Conductor",
    descripcion: "Conductores de ambulancia y vehículo institucional.",
    grupo: "CONDUCTOR",
    requiereRethus: false,
    cursos: ["CONDUCTOR"],
    vacunas: "ADMINISTRATIVO",
  },
];

/** Etiqueta del grupo 16, para explicar en pantalla de dónde sale el ítem. */
const ETIQUETA_GRUPO: Record<ClaveGrupo, string> = {
  ASISTENCIAL_BASICO: "16.1 Todo el personal asistencial",
  ASISTENCIAL_ADMINISTRATIVO: "16.2 Todo el personal asistencial y administrativo",
  MEDICO: "16.3 Personal médico",
  MEDICO_ENFERMERIA: "16.4 Personal médico y profesionales en enfermería",
  ENFERMERIA_PROFESIONAL: "16.5 Personal profesional de enfermería",
  TRIADA_CLINICA: "16.6 Personal médico, profesionales y auxiliares de enfermería",
  AUXILIAR_ENFERMERIA: "16.7 Personal auxiliar de enfermería",
  LABORATORIO: "16.8 Personal de laboratorio clínico",
  VACUNACION: "16.9 Personal de vacunación",
  ULTRASONIDO: "16.10 Médico especialista en imágenes diagnósticas por ultrasonido",
  CONDUCTOR: "16.11 Conductores",
};

const ETIQUETA_VACUNA: Record<ClaveVacuna, string> = {
  ASISTENCIAL: "17. Todo el personal asistencial",
  ADMINISTRATIVO: "17.1. Todo el personal administrativo",
};

/**
 * Lista completa de un perfil, en el orden exacto del formato impreso:
 * 1–15, cursos 16.x, vacunas 17, 18–36, contractuales, por adición.
 */
export function itemsDelPerfil(perfil: PerfilPersonal): ItemChecklist[] {
  // `satisfies` conserva el tipo literal de cada objeto, así que las entradas
  // que no traen `vigenciaMeses` no lo tienen ni siquiera como opcional: se
  // ensancha a `Curso[]` al leer. El grupo queda en alcance porque de él sale
  // la etiqueta `16.x` que explica en pantalla de dónde viene el requisito.
  const cursos: Base[] = perfil.cursos.flatMap((g) =>
    (GRUPOS_CURSOS[g] as Curso[]).map((c) => ({
      referencia: c.referencia,
      seccion: "REQUISITOS_MINIMOS" as const,
      nombre: c.nombre,
      codigo: codigoDeNombre(c.nombre),
      obligatorio: true,
      requiereVencimiento: c.vigenciaMeses !== undefined,
      vigenciaMeses: c.vigenciaMeses,
      aplicaA: ETIQUETA_GRUPO[g],
    })),
  );

  const vacunas: Base[] = (VACUNACIONES[perfil.vacunas] as Curso[]).map((v) => ({
    referencia: v.referencia,
    seccion: "REQUISITOS_MINIMOS" as const,
    nombre: v.nombre,
    codigo: "VACUNACION",
    obligatorio: true,
    requiereVencimiento: v.vigenciaMeses !== undefined,
    vigenciaMeses: v.vigenciaMeses,
    aplicaA: ETIQUETA_VACUNA[perfil.vacunas],
  }));

  const post = DESPUES_DE_CURSOS.filter((i) => i.codigo !== "RETHUS" || perfil.requiereRethus);

  // Dentro de un perfil no puede repetirse la misma referencia (dos grupos
  // del 16 pueden traer el mismo curso en perfiles distintos, nunca en uno).
  const referencia = new Set<string>();
  const propios = (items: Base[]) => items.filter((i) => !referencia.has(i.referencia) && referencia.add(i.referencia));

  return [
    ...propios(ANTES_DE_CURSOS),
    ...propios(cursos),
    ...propios(vacunas),
    ...propios(post),
    ...propios(CONTRACTUALES),
    ...propios(POR_ADICION),
  ].map((i, n) => ({ ...i, orden: n + 1 }));
}

/** Deriva un clasificador de documento estable a partir del nombre del ítem. */
function codigoDeNombre(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
}

/** Referencia de control del documento oficial, para la cabecera de la vista. */
export const CONTROL_DOCUMENTO = {
  codigo: "JU-JU-FOR-01-2.1",
  version: 13,
  fechaAprobacion: "2026-05-20",
  nombre:
    "Procedimiento contratación - selección y vinculación de personal. Formato lista de chequeo requisitos mínimos de contratación persona natural",
  refrenda: "Acta Comité Institucional de Gestión y Desempeño No. 05 del 20 de mayo de 2026",
} as const;
