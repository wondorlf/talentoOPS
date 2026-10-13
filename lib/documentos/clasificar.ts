/**
 * Clasificación de un documento contra la lista de chequeo oficial.
 *
 * Toma el texto extraído (y el nombre del archivo, que muchas veces ya trae
 * la pista) y propone **qué requisito del formato JU-JU-FOR-01-2.1 satisface**.
 * Ese código es lo que permite decir "falta la póliza del contrato 056" sin
 * que nadie tenga que etiquetar cada archivo a mano.
 *
 * No es un modelo: son reglas ordenadas, de la más específica a la más
 * general, sobre los términos que aparecen literalmente en los documentos del
 * hospital. Es deliberado — un modelo habría que entrenarlo y calibrarlo, y
 * acá se necesita algo que se pueda explicar ante auditoría ("clasificado
 * como POLIZA porque el texto contiene 'póliza de cumplimiento'").
 *
 * Se normaliza acentos y mayúsculas antes de comparar: los escaneos traen
 * `PÓLIZA`, `POLIZA`, `póliza` y `Poliza` indistintamente.
 */

import type { Seccion } from "../data/checklist-oficial";

export interface Clasificacion {
  /** Código del requisito, o `DESCONOCIDO`. */
  codigo: string;
  /** Nombre para mostrar. */
  tipo: string;
  /** Bloque del formato al que pertenece. */
  seccion: Seccion | null;
  /** A qué contratos aplica este documento. */
  ambito: "CONTRATO" | "CONTRATISTA" | "AMBOS";
  confianza: number;
  /** Clase gruesa, para agrupar en la UI. */
  clase: ClaseDocumento;
}

export type ClaseDocumento =
  | "CONTRATO"
  | "ACTA"
  | "CERTIFICADO"
  | "PLANILLA"
  | "INFORME"
  | "CARTA"
  | "FORMATO"
  | "OTRO";

interface Regla {
  /** Términos que deben aparecer (en texto normalizado). */
  si: string[];
  /** Términos que lo descartan. */
  no?: string[];
  codigo: string;
  tipo: string;
  seccion: Seccion | null;
  ambito: Clasificacion["ambito"];
  clase: ClaseDocumento;
  confianza: number;
}

/**
 * El orden importa: la primera regla cuyos `si` estén presentes y cuyos `no`
 * ausentes gana. Las específicas van arriba y las generales abajo.
 */
const REGLAS: Regla[] = [
  /* --- contrato y sus eventos --- */
  {
    si: ["acta de iniciacion", "acta de inicio de ejecucion"],
    codigo: "ACTA_INICIO", tipo: "Acta de inicio", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "ACTA", confianza: 0.95,
  },
  {
    si: ["acta de suspension"],
    codigo: "ACTA_SUSPENSION", tipo: "Acta de suspensión", seccion: null,
    ambito: "CONTRATO", clase: "ACTA", confianza: 0.95,
  },
  {
    si: ["delegacion", "supervision"],
    no: ["acta de"],
    codigo: "DELEGACION_SUPERVISION", tipo: "Delegación de supervisión", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["minuta", "adicional"],
    codigo: "MINUTA_ADICION", tipo: "Minuta de adicional o prórroga", seccion: "POR_ADICION",
    ambito: "CONTRATO", clase: "CONTRATO", confianza: 0.9,
  },
  {
    si: ["minuta"],
    codigo: "MINUTA", tipo: "Minuta del contrato", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "CONTRATO", confianza: 0.9,
  },
  {
    si: ["contrato de prestacion de servicios", "contrato de suministro", "contrato de obra"],
    codigo: "MINUTA", tipo: "Contrato", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "CONTRATO", confianza: 0.85,
  },
  {
    si: ["oficio de solicitud", "solicitud de adicional"],
    codigo: "SOLICITUD_ADICION", tipo: "Oficio de solicitud de adicional", seccion: "POR_ADICION",
    ambito: "CONTRATO", clase: "CARTA", confianza: 0.9,
  },
  {
    si: ["concepto favorable", "acta de comite"],
    no: ["evaluacion"],
    codigo: "CONCEPTO_ADICION", tipo: "Acta de comité / concepto favorable", seccion: "POR_ADICION",
    ambito: "CONTRATO", clase: "ACTA", confianza: 0.75,
  },

  /* --- presupuesto --- */
  {
    si: ["certificado de disponibilidad presupuestal"],
    no: ["adicional"],
    codigo: "CDP", tipo: "Certificado de disponibilidad presupuestal (CDP)",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATO", clase: "CERTIFICADO", confianza: 0.95,
  },
  {
    si: ["certificado de disponibilidad presupuestal", "adicional"],
    codigo: "CDP_ADICION", tipo: "CDP de adicional", seccion: "POR_ADICION",
    ambito: "CONTRATO", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["registro presupuestal"],
    codigo: "RP", tipo: "Registro presupuestal (RP)", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "CERTIFICADO", confianza: 0.95,
  },
  {
    si: ["plan anual de adquisiciones"],
    codigo: "PLAN_ANUAL_ADQUISICIONES", tipo: "Plan Anual de Adquisiciones",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATO", clase: "FORMATO", confianza: 0.95,
  },
  {
    si: ["estudio previo"],
    codigo: "ESTUDIO_PREVIO", tipo: "Estudio previo", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATO", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["matriz de riesgos"],
    codigo: "MATRIZ_RIESGOS", tipo: "Matriz de riesgos", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATO", clase: "FORMATO", confianza: 0.9,
  },

  /* --- pólizas e impuestos --- */
  {
    si: ["poliza de cumplimiento", "poliza de responsabilidad civil", "certificado de poliza", "aprobacion de poliza"],
    codigo: "POLIZA", tipo: "Póliza", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "CONTRATO", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["impuestos municipales", "pago de impuestos"],
    codigo: "IMPUESTOS_MUNICIPALES", tipo: "Pago de impuestos municipales",
    seccion: "DOCUMENTOS_CONTRACTUALES", ambito: "CONTRATO", clase: "CERTIFICADO", confianza: 0.85,
  },

  /* --- seguridad social: el control del 40% --- */
  {
    si: ["planilla", "seguridad social"],
    codigo: "SEGURIDAD_SOCIAL", tipo: "Planilla de seguridad social",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "PLANILLA", confianza: 0.9,
  },
  {
    si: ["planilla pila"],
    codigo: "SEGURIDAD_SOCIAL", tipo: "Planilla PILA",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "PLANILLA", confianza: 0.9,
  },
  {
    si: ["afiliacion", "pension"],
    codigo: "AFILIACION_PENSION", tipo: "Certificado de afiliación a pensión",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["afiliacion", "salud"],
    codigo: "AFILIACION_SALUD", tipo: "Certificado de afiliación a salud",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["afiliacion", "arl"], codigo: "ARL", tipo: "Certificado de afiliación ARL",
    seccion: "DOCUMENTOS_CONTRACTUALES", ambito: "AMBOS", clase: "CERTIFICADO", confianza: 0.9,
  },

  /* --- requisitos de la persona --- */
  {
    si: ["rethus"], codigo: "RETHUS", tipo: "Registro RETHUS / Secretaría de Salud",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["carnet de vacunacion", "carn de vacunacion", "vacunacion: covid", "esquema de vacunacion"],
    codigo: "VACUNACION", tipo: "Carné de vacunación", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["antecedentes disciplinarios", "procuraduria general"],
    codigo: "ANTECEDENTES_PROCURADURIA", tipo: "Antecedentes disciplinarios",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["antecedentes fiscales", "contraloria general"],
    codigo: "ANTECEDENTES_CONTRALORIA", tipo: "Antecedentes fiscales",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["antecedentes judiciales", "certificado de conducta"],
    codigo: "ANTECEDENTES_JUDICIALES", tipo: "Antecedentes judiciales",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["medidas correctivas"],
    codigo: "MEDIDAS_CORRECTIVAS", tipo: "Medidas correctivas", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["redam", "deudor alimentario moroso"],
    codigo: "REDAM", tipo: "Certificado REDAM / paz y salvo no deudor",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["registro unico tributario"],
    codigo: "RUT", tipo: "RUT", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["hoja de vida", "formato unico de hoja de vida"],
    codigo: "HOJA_DE_VIDA_SIGEP", tipo: "Hoja de vida (SIGEP)",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["tarjeta profesional", "matricula profesional", "colegio profesional"],
    codigo: "TARJETA_PROFESIONAL", tipo: "Tarjeta / matrícula profesional",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.85,
  },
  {
    si: ["acta de grado", "diploma"],
    codigo: "DIPLOMA", tipo: "Diploma / acta de grado", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.85,
  },
  {
    si: ["libreta militar"],
    codigo: "LIBRETA_MILITAR", tipo: "Libreta militar", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["examen pre - ocupacional", "examen pre ocupacional", "preocupacional"],
    codigo: "EXAMEN_PREOCUPACIONAL", tipo: "Examen pre-ocupacional",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["certificado de idoneidad"],
    codigo: "IDONEIDAD", tipo: "Certificado de idoneidad", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["declaracion de bienes"],
    codigo: "DECLARACION_BIENES", tipo: "Declaración de bienes y rentas",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["conflicto de intereses"],
    codigo: "DECLARACION_CONFLICTO", tipo: "Declaración de conflicto de intereses",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.9,
  },
  {
    si: ["inhabilidades e incompatibilidades"],
    codigo: "INHABILIDADES", tipo: "Certificación de inhabilidades e incompatibilidades",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["confidencialidad"],
    codigo: "CONFIDENCIALIDAD", tipo: "Compromiso de confidencialidad",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.85,
  },
  {
    si: ["anticorrupcion"],
    codigo: "COMPROMISO_ANTICORRUPCION", tipo: "Compromiso anticorrupción",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.85,
  },
  {
    si: ["proteccion de datos personales", "habeas data"],
    codigo: "AUTORIZACION_DATOS", tipo: "Autorización de tratamiento de datos personales",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.85,
  },
  {
    si: ["cedula de ciudadania"],
    codigo: "CEDULA", tipo: "Cédula de ciudadanía", seccion: "REQUISITOS_MINIMOS",
    ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.85,
  },
  {
    si: ["induccion"],
    codigo: "INDUCCION", tipo: "Formato de inducción / re-inducción",
    seccion: "DOCUMENTOS_CONTRACTUALES", ambito: "CONTRATISTA", clase: "FORMATO", confianza: 0.85,
  },

  /* --- ejecución --- */
  {
    si: ["acta de liquidacion"],
    codigo: "INFORME_MENSUAL", tipo: "Acta de liquidación",
    seccion: "DOCUMENTOS_CONTRACTUALES", ambito: "CONTRATO", clase: "ACTA", confianza: 0.8,
  },
  {
    si: ["informe de actividades", "informe de gestion", "informe de supervision"],
    codigo: "INFORME_MENSUAL", tipo: "Informe de actividades",
    seccion: "DOCUMENTOS_CONTRACTUALES", ambito: "CONTRATO", clase: "INFORME", confianza: 0.9,
  },
  {
    si: ["paz y salvo"],
    codigo: "PAZ_Y_SALVO", tipo: "Paz y salvo", seccion: "DOCUMENTOS_CONTRACTUALES",
    ambito: "AMBOS", clase: "CERTIFICADO", confianza: 0.9,
  },
  {
    si: ["certificacion de experiencia", "certificado de experiencia"],
    codigo: "EXPERIENCIA", tipo: "Certificado de experiencia",
    seccion: "REQUISITOS_MINIMOS", ambito: "CONTRATISTA", clase: "CERTIFICADO", confianza: 0.85,
  },
];

/* ------------------------------------------------------------------ */

/** Sólo minúsculas, sin acentos, con espacios colapsados. */
export function normalizarClave(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Propone a qué requisito corresponde el documento.
 *
 * Compara sobre el **texto y el nombre del archivo**: en la práctica el
 * nombre ya trae la pista (`Contrato 056 de 2025.docx`,
 * `Planilla seguridad social octubre.pdf`), y usarlo evita depender de que
 * el OCR haya salido bien.
 */
export function clasificar(texto: string, nombreArchivo: string): Clasificacion {
  const hay = `${normalizarClave(nombreArchivo)} ${normalizarClave(texto).slice(0, 8000)}`;

  for (const r of REGLAS) {
    if (r.si.every((t) => hay.includes(t)) && !r.no?.some((t) => hay.includes(t))) {
      return {
        codigo: r.codigo, tipo: r.tipo, seccion: r.seccion,
        ambito: r.ambito, clase: r.clase, confianza: r.confianza,
      };
    }
  }

  return {
    codigo: "DESCONOCIDO",
    tipo: claseGenerica(hay),
    seccion: null,
    ambito: "AMBOS",
    clase: claseGenericaClase(hay),
    confianza: 0.4,
  };
}

function claseGenerica(hay: string): string {
  if (hay.includes("contrato")) return "Contrato";
  if (hay.includes("acta")) return "Acta";
  if (hay.includes("certificado") || hay.includes("certificacion")) return "Certificado";
  if (hay.includes("oficio") || hay.includes("carta")) return "Oficio / carta";
  if (hay.includes("informe")) return "Informe";
  if (hay.includes("planilla")) return "Planilla";
  return "Documento sin clasificar";
}

function claseGenericaClase(hay: string): ClaseDocumento {
  if (hay.includes("contrato")) return "CONTRATO";
  if (hay.includes("acta")) return "ACTA";
  if (hay.includes("certificad") || hay.includes("certificacion")) return "CERTIFICADO";
  if (hay.includes("planilla")) return "PLANILLA";
  if (hay.includes("informe")) return "INFORME";
  if (hay.includes("oficio") || hay.includes("carta")) return "CARTA";
  if (hay.includes("formato")) return "FORMATO";
  return "OTRO";
}
