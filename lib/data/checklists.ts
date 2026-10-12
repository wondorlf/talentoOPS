/**
 * Checklists diferenciados por tipo de personal.
 * Fuente: `entregable/db/seed_checklists.sql` (espejo en TypeScript para el MVP;
 * al conectar MariaDB se reemplaza por una consulta a `checklist_item`).
 */

import type { TipoPersonal } from "./tipos";

export interface ItemChecklist {
  orden: number;
  nombre: string;
  codigo: string;
  obligatorio: boolean;
  requiereVencimiento: boolean;
}

export interface Checklist {
  tipo: TipoPersonal;
  nombre: string;
  modalidad: string;
  items: ItemChecklist[];
}

export const CHECKLISTS: Checklist[] = [
  {
    tipo: "MEDICO",
    nombre: "Checklist Personal Médico",
    modalidad: "TODAS",
    items: [
      { orden: 1, nombre: "Hoja de vida", codigo: "HOJA_DE_VIDA", obligatorio: true, requiereVencimiento: false },
      { orden: 2, nombre: "Cédula de ciudadanía", codigo: "CEDULA", obligatorio: true, requiereVencimiento: false },
      { orden: 3, nombre: "Título de médico", codigo: "TITULO", obligatorio: true, requiereVencimiento: false },
      { orden: 4, nombre: "Registro único RETHUS", codigo: "RETHUS", obligatorio: true, requiereVencimiento: true },
      { orden: 5, nombre: "Tarjeta profesional / resolución", codigo: "RESOLUCION", obligatorio: true, requiereVencimiento: false },
      { orden: 6, nombre: "Diploma de especialidad (si aplica)", codigo: "ESPECIALIDAD", obligatorio: false, requiereVencimiento: false },
      { orden: 7, nombre: "Certificado de afiliación EPS", codigo: "EPS", obligatorio: true, requiereVencimiento: true },
      { orden: 8, nombre: "Certificado ARL vigente", codigo: "ARL", obligatorio: true, requiereVencimiento: true },
      { orden: 9, nombre: "Póliza de responsabilidad civil", codigo: "POLIZA", obligatorio: true, requiereVencimiento: true },
      { orden: 10, nombre: "Certificados de experiencia", codigo: "CERTIFICADO", obligatorio: true, requiereVencimiento: false },
      { orden: 11, nombre: "Certificado de aseguramiento (Fondo)", codigo: "SEGURIDAD_SOCIAL", obligatorio: true, requiereVencimiento: true },
      { orden: 12, nombre: "Certificado de curso de soporte vital", codigo: "CURSO", obligatorio: false, requiereVencimiento: true },
    ],
  },
  {
    tipo: "ASISTENCIAL",
    nombre: "Checklist Personal Asistencial",
    modalidad: "TODAS",
    items: [
      { orden: 1, nombre: "Hoja de vida", codigo: "HOJA_DE_VIDA", obligatorio: true, requiereVencimiento: false },
      { orden: 2, nombre: "Cédula de ciudadanía", codigo: "CEDULA", obligatorio: true, requiereVencimiento: false },
      { orden: 3, nombre: "Diploma técnico o auxiliar", codigo: "TITULO", obligatorio: true, requiereVencimiento: false },
      { orden: 4, nombre: "Certificado de afiliación EPS", codigo: "EPS", obligatorio: true, requiereVencimiento: true },
      { orden: 5, nombre: "Certificado ARL vigente", codigo: "ARL", obligatorio: true, requiereVencimiento: true },
      { orden: 6, nombre: "Certificados de experiencia", codigo: "CERTIFICADO", obligatorio: true, requiereVencimiento: false },
      { orden: 7, nombre: "Certificado de aseguramiento (Fondo)", codigo: "SEGURIDAD_SOCIAL", obligatorio: true, requiereVencimiento: true },
      { orden: 8, nombre: "Curso de bioseguridad", codigo: "CURSO", obligatorio: true, requiereVencimiento: true },
      { orden: 9, nombre: "Certificado de vacunación (si aplica)", codigo: "VACUNACION", obligatorio: false, requiereVencimiento: true },
    ],
  },
  {
    tipo: "ADMINISTRATIVO",
    nombre: "Checklist Personal Profesional Administrativo",
    modalidad: "TODAS",
    items: [
      { orden: 1, nombre: "Hoja de vida", codigo: "HOJA_DE_VIDA", obligatorio: true, requiereVencimiento: false },
      { orden: 2, nombre: "Cédula de ciudadanía", codigo: "CEDULA", obligatorio: true, requiereVencimiento: false },
      { orden: 3, nombre: "Título profesional", codigo: "TITULO", obligatorio: true, requiereVencimiento: false },
      { orden: 4, nombre: "Tarjeta profesional (si aplica)", codigo: "RESOLUCION", obligatorio: false, requiereVencimiento: false },
      { orden: 5, nombre: "Certificado de afiliación EPS", codigo: "EPS", obligatorio: true, requiereVencimiento: true },
      { orden: 6, nombre: "Certificado ARL vigente", codigo: "ARL", obligatorio: true, requiereVencimiento: true },
      { orden: 7, nombre: "Certificados de experiencia", codigo: "CERTIFICADO", obligatorio: true, requiereVencimiento: false },
      { orden: 8, nombre: "Póliza de responsabilidad civil", codigo: "POLIZA", obligatorio: true, requiereVencimiento: true },
      { orden: 9, nombre: "Certificado de aseguramiento (Fondo)", codigo: "SEGURIDAD_SOCIAL", obligatorio: true, requiereVencimiento: true },
      { orden: 10, nombre: "Certificado de antecedentes judiciales", codigo: "ANTECEDENTES", obligatorio: true, requiereVencimiento: true },
    ],
  },
];

export function checklistDe(tipo: TipoPersonal): Checklist {
  return CHECKLISTS.find((c) => c.tipo === tipo) ?? CHECKLISTS[0];
}

export const NOMBRE_TIPO: Record<TipoPersonal, string> = {
  MEDICO: "Personal médico",
  ASISTENCIAL: "Personal asistencial",
  ADMINISTRATIVO: "Personal profesional administrativo",
};
