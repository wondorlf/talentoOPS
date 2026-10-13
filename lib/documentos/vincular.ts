/**
 * Vinculación de un documento con el contrato al que pertenece.
 *
 * El hospital escribe el número de contrato de tres formas distintas según
 * el documento: en el contrato aparece `056 de 2025`, en las actas
 * `CTO-056`, y en el sistema `OPS-2026-001`. Comparar literalmente no sirve
 * para nada, así que se comparan **normalizando** y se devuelve una lista de
 * candidatos ordenada por confianza.
 *
 * **Nada se vincula solo.** El resultado es una propuesta; el vínculo se
 * guarda con `vinculoConfirmado = false` hasta que alguien lo ratifica. Es el
 * mismo human-in-the-loop del resto del producto, y acá es doblemente
 * necesario: vincular mal un documento significa atribuirle un pago al
 * contrato equivocado.
 */

import { prisma } from "../data/prisma";
import type { NumeroContrato } from "./extraer";

export interface CandidatoContrato {
  contratoId: number;
  numero: string;
  contratista: string;
  objeto: string;
  confianza: number;
  /** Por qué se propone, para que la revisión entienda sin adivinar. */
  razon: string;
}

/** Sólo dígitos, para comparar `OPS-2026-001` con `001` y con `1`. */
const digitos = (s: string): string => s.replace(/\D/g, "");

/**
 * Busca el contrato que corresponde al número detectado en el documento.
 *
 * Devuelve todos los candidatos razonables, no sólo el mejor: si hay dos
 * contratos con el mismo número en años distintos, quien revisa elige con la
 * información a la vista.
 */
export async function candidatosPara(
  detectado: NumeroContrato,
): Promise<CandidatoContrato[]> {
  const contratos = await prisma.contrato.findMany({
    select: {
      id: true,
      numero: true,
      objeto: true,
      fechaInicio: true,
      contratista: { select: { nombres: true, apellidos: true } },
    },
    take: 500,
  });

  const d = digitos(detectado.numero);
  if (!d) return [];

  const resultados: CandidatoContrato[] = [];

  for (const c of contratos) {
    const cd = digitos(c.numero);
    const nombre = `${c.contratista.nombres} ${c.contratista.apellidos}`;
    const anioContrato = c.fechaInicio.getUTCFullYear();

    let confianza = 0;
    let razon = "";

    if (c.numero.toLowerCase() === detectado.numero.toLowerCase()) {
      confianza = 1;
      razon = "Número idéntico al del sistema";
    } else if (cd && cd === d) {
      // Mismos dígitos: "OPS-2026-001" vs "001"
      confianza = 0.9;
      razon = `Mismos dígitos (${d})`;
    } else if (cd.length >= 3 && cd.endsWith(d) && d.length >= 3) {
      // El del sistema termina en el detectado: "OPS-2026-001" vs "1"
      confianza = 0.75;
      razon = `El número del sistema termina en ${d}`;
    } else {
      continue;
    }

    // El año separa "019 de 2025" de "019 de 2024", que sí son contratos
    // distintos en un hospital que renueva cada año.
    if (detectado.anio) {
      if (detectado.anio === anioContrato) {
        confianza = Math.min(1, confianza + 0.05);
        razon += ` · coincide el año ${detectado.anio}`;
      } else {
        confianza -= 0.3;
        razon += ` · el documento dice ${detectado.anio} y el contrato inicia ${anioContrato}`;
      }
    }

    if (confianza <= 0.2) continue;
    resultados.push({ contratoId: c.id, numero: c.numero, contratista: nombre, objeto: c.objeto, confianza, razon });
  }

  return resultados.sort((a, b) => b.confianza - a.confianza);
}

/**
 * El mejor candidato, si supera el umbral de proponerse.
 *
 * Por debajo de 0.75 no se muestra como sugerencia: mejor dejarlo sin
 * vincular y que se asigne a mano que sugerir algo probablemente equivocado,
 * porque una sugerencia errónea tiende a aceptarse sin mirar.
 */
export async function mejorCandidato(detectado: NumeroContrato): Promise<CandidatoContrato | null> {
  const c = await candidatosPara(detectado);
  return c.length && c[0].confianza >= 0.75 ? c[0] : null;
}
