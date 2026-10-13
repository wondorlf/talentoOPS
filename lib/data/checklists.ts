/**
 * Catálogo de checklists por tipo de personal.
 *
 * **Las listas ya no se escriben a mano.** Se derivan de
 * `checklist-oficial.ts`, que transcribe el formato real del hospital
 * (JU-JU-FOR-01-2.1 v13). Mantener dos copias del mismo listado —una en
 * TypeScript y otra en la base— es exactamente cómo se termina con una
 * checklist que dice una cosa en pantalla y otra en el acta.
 *
 * Los perfiles, la sección, la referencia del formato impreso y las vigencias
 * viven en el módulo oficial; aquí sólo se arma la forma que espera la UI.
 *
 * De aquí salen también `seed.ts` y la tabla de clasificación de documentos,
 * así que un cambio en la lista oficial se propaga a las tres sin migración.
 */

import {
  CONTROL_DOCUMENTO,
  PERFILES,
  itemsDelPerfil,
  type ItemChecklist,
} from "./checklist-oficial";
import { NOMBRE_TIPO, type TipoPersonal } from "./tipos";

export { CONTROL_DOCUMENTO, NOMBRE_TIPO };
export type { ItemChecklist, Seccion } from "./checklist-oficial";
export { PERFILES, itemsDelPerfil };

export interface Checklist {
  tipo: TipoPersonal;
  nombre: string;
  modalidad: string;
  items: ItemChecklist[];
}

export const CHECKLISTS: Checklist[] = PERFILES.map((p) => ({
  tipo: p.codigo as TipoPersonal,
  nombre: `Requisitos minimos - ${p.nombre}`,
  modalidad: "TODAS",
  items: itemsDelPerfil(p),
}));

export function checklistDe(tipo: TipoPersonal): Checklist {
  return CHECKLISTS.find((c) => c.tipo === tipo) ?? CHECKLISTS[0];
}
