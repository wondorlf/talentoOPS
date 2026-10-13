/**
 * Extracción de campos del texto de un documento.
 *
 * Los patrones no son inventados: se derivaron de los documentos reales del
 * hospital (actas de inicio 019, 056 y 098, y las actas de liquidación 338 y
 * 373), cuyo texto se tomó de las extracciones de referencia. La forma típica
 * es una tabla con etiqueta y valor:
 *
 *   CONTRATO DE PRESTACION DE SERVICIOS DE APOYO A LA GESTION No. 056 DE 2025
 *   CONTRATANTE: | E.S.E. HOSPITAL LOCAL DE TAURAMENA
 *   CONTRATISTA: | MARIA JOSE VALENCIA PERILLA
 *   PLAZO: | SEIS (06) MESES
 *   VALOR DEL CONTRATO: | $13.680.000
 *
 * Pero el mismo dato aparece también en prosa, dentro del cuerpo del acta
 * ("... del Contrato de Prestación de Servicios No. 019 de Enero 13 del
 * 2025"), así que cada campo tiene varios patrones ordenados de más a menos
 * específico.
 *
 * **Todo hallazgo lleva confianza.** Nada de esto se guarda como verdad: se
 * propone y una persona confirma. Es el mismo contrato human-in-the-loop que
 * aplica al resto de la IA del producto.
 */

import { normalizar } from "./texto";

export interface Hallazgo {
  /** Etiqueta del campo (`numeroContrato`, `valor`, …). */
  campo: string;
  valor: string;
  /** 0 a 1. 0.9 = etiqueta explícita; 0.6 = deducido de prosa. */
  confianza: number;
  /** Qué patrón lo encontró, para poder auditar por qué se dijo algo. */
  patron: string;
}

export interface NumeroContrato {
  /** Tal como aparece en el documento (`019`, `338`, `CTO-056`). */
  numero: string;
  /** Sólo dígitos, para poder comparar contra `OPS-2026-001`. */
  digitos: string;
  anio?: number;
  confianza: number;
}

export interface CamposDocumento {
  numeroContrato?: NumeroContrato;
  contratista?: string;
  contratante?: string;
  supervisor?: string;
  objeto?: string;
  valorContrato?: number;
  plazoTexto?: string;
  plazoMeses?: number;
  plazoDias?: number;
  /** Fecha en ISO (YYYY-MM-DD), del acta o de la firma. */
  fecha?: string;
  documentoContratista?: string;
  hallazgos: Hallazgo[];
}

const VACIO: CamposDocumento = { hallazgos: [] };

/* ------------------------------------------------------------------ */
/* Número de contrato                                                  */
/* ------------------------------------------------------------------ */

interface PatronNumero {
  id: string;
  re: RegExp;
  confianza: number;
  /** Toma el match y devuelve {numero, anio}. */
  extraer: (m: RegExpExecArray) => { numero: string; anio?: number };
}

const anioDe = (m: RegExpExecArray, desde = 0): number | undefined => {
  const alrededor = m.input.slice(Math.max(0, m.index - 40), m.index + 90);
  const y = alrededor.match(/\b(19|20)\d{2}\b/);
  return y ? Number(y[0]) : desde || undefined;
};

/**
 * Ordenados de más a menos específico. El primero que da resultado gana;
 * si dos patrones discordantes encuentran números distintos, ambos quedan en
 * `hallazgos` y es la revisión humana la que resuelve.
 */
/**
 * `No.`, `Nº`, `N°`, `No` — los cinco aparecen en los documentos reales del
 * hospital (el acta de liquidación 373 usa `Nº 374`).
 */
const NRO = String.raw`N(?:o\.?|º|°|#)`;

const PATRONES_NUMERO: PatronNumero[] = [
  {
    id: "contrato-no-anio",
    // "CONTRATO … No. 019 DE 2025" / "CONTRATO No. 338 DEL 2024"
    re: new RegExp(String.raw`\bCONTRATO\b[\s\S]{0,90}?\b${NRO}\s*:?\s*(\d{1,4})\s*(?:DE|DEL)\s*((?:19|20)\d{2})\b`, "gi"),
    confianza: 0.95,
    extraer: (m) => ({ numero: m[1], anio: Number(m[2]) }),
  },
  {
    id: "contrato-no-fecha-completa",
    // "CONTRATO No. 338 DEL 30 DE SEPTIEMBRE DE 2024"
    re: new RegExp(
      String.raw`\bCONTRATO\b[\s\S]{0,90}?\b${NRO}\s*:?\s*(\d{1,4})\s+DEL\s+\d{1,2}\s+DE\s+\w+\s+DE\s+((?:19|20)\d{2})\b`,
      "gi",
    ),
    confianza: 0.95,
    extraer: (m) => ({ numero: m[1], anio: Number(m[2]) }),
  },
  {
    id: "contrato-no-fecha",
    // "Contrato de Prestación de Servicios No. 056 de Enero 16 del 2025"
    re: new RegExp(
      String.raw`\bCONTRATO\b[\s\S]{0,90}?\b${NRO}\s*:?\s*(\d{1,4})\s+de\s+\w+\s+\d{1,2}\s+del\s+((?:19|20)\d{2})\b`,
      "gi",
    ),
    confianza: 0.9,
    extraer: (m) => ({ numero: m[1], anio: Number(m[2]) }),
  },
  {
    id: "campo-tabla",
    // "No. De Contrato: 056" (formato del checklist)
    re: new RegExp(String.raw`\b${NRO}\s*De\s*Contrato\s*:?\s*\|?\s*([A-Za-z0-9\-]{1,12})\b`, "gi"),
    confianza: 0.85,
    extraer: (m) => ({ numero: m[1], anio: anioDe(m) }),
  },
  {
    id: "prefijo-cto",
    re: /\bCTO[-\s]?(\d{1,4})\b/gi,
    confianza: 0.8,
    extraer: (m) => ({ numero: `CTO-${m[1]}`, anio: anioDe(m) }),
  },
  {
    id: "contrato-no",
    // Último recurso: sólo "No. n" dentro de una ventana corta tras CONTRATO.
    re: new RegExp(String.raw`\bCONTRATO\b[\s\S]{0,90}?\b${NRO}\s*:?\s*(\d{1,4})\b`, "gi"),
    confianza: 0.7,
    extraer: (m) => ({ numero: m[1], anio: anioDe(m) }),
  },
];

function extraerNumeroContrato(texto: string): NumeroContrato[] {
  const vistos = new Map<string, NumeroContrato>();

  for (const p of PATRONES_NUMERO) {
    p.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = p.re.exec(texto)) !== null) {
      const { numero, anio } = p.extraer(m);
      if (!numero) continue;
      const digitos = numero.replace(/\D/g, "");
      // Un "número" sin dígitos o con demasiados no es un contrato: es ruido
      // de la ventana. 1–4 dígitos cubre 019, 056, 338 y hasta 9999.
      if (!digitos || digitos.length > 4) continue;

      const clave = `${digitos}-${anio ?? ""}`;
      const previo = vistos.get(clave);
      if (!previo || previo.confianza < p.confianza) {
        vistos.set(clave, { numero, digitos, anio, confianza: p.confianza });
      }
      // Un solo hallazgo por patrón: el primero es el que está en el título.
      break;
    }
  }

  return [...vistos.values()];
}

/* ------------------------------------------------------------------ */
/* Etiquetas de tabla                                                  */
/* ------------------------------------------------------------------ */

/**
 * Lee `ETIQUETA: | valor` conservando sólo su fila.
 *
 * Exigir los dos puntos no es detallismo: sin ellos, `CONTRATISTA` con
 * independencia de mayúsculas también casaba con "...en condición de
 * **contratista**, de una parte" y se devolvía media página de prosa como si
 * fuera el nombre.
 */
function porEtiqueta(
  texto: string,
  etiquetas: string[],
  patron: string,
  conf: number,
  validar?: (v: string) => boolean,
): Hallazgo | null {
  for (const e of etiquetas) {
    const re = new RegExp(String.raw`\b${e}\b\s*:\s*([^\n]{1,300})`, "i");
    const m = re.exec(texto);
    if (!m) continue;

    // Los encabezados de tabla corren una etiqueta tras otra en la misma
    // línea ("Nombre Del Contratista: Documento de Identidad: No. De
    // Contrato: …"); el valor se corta en la etiqueta siguiente que se
    // reconozca.
    let valor = m[1].replace(/\s+/g, " ").replace(/^[\s:|]+/, "").trim();
    const corte = valor.search(
      /\s:\s|\b(?:DOCUMENTO DE IDENTIDAD|NO\.?\s*DE CONTRATO|FECHA DE INGRESO|CONTRATANTE|CONTRATISTA|SUPERVISORA?|PLAZO|VALOR(?: INICIAL)? DEL CONTRATO|OBJETO CONTRACTUAL)\b/i,
    );
    if (corte > 0) valor = valor.slice(0, corte).trim();

    if (!valor) continue;
    if (validar && !validar(valor)) continue;
    return { campo: etiquetas[0], valor, confianza: conf, patron };
  }
  return null;
}

/** Un nombre de persona o área: 2–8 palabras, al menos 2 con inicial mayúscula. */
function esNombre(valor: string): boolean {
  const palabras = valor.split(/\s+/).filter(Boolean);
  if (palabras.length < 2 || palabras.length > 8) return false;
  return palabras.filter((p) => /^[A-ZÁÉÍÓÚÑ]/.test(p)).length >= 2;
}

/* ------------------------------------------------------------------ */
/* Valores                                                             */
/* ------------------------------------------------------------------ */

/** "13.680.000" / "$46.800.000" / "13800000" → entero en pesos. */
export function pesosATexto(bruto: string): number | null {
  const limpio = bruto.replace(/[^\d.,]/g, "").trim();
  if (!limpio) return null;

  if (/^\d{1,3}(\.\d{3})+$/.test(limpio)) return Number(limpio.replace(/\./g, ""));
  if (/^\d+$/.test(limpio)) return Number(limpio);
  if (/^\d{1,3}(,\d{3})+$/.test(limpio)) return Number(limpio.replace(/,/g, ""));
  if (/^\d+(?:[.,]\d+)?$/.test(limpio)) return Number(limpio.replace(",", "."));
  return null;
}

const NUMEROS: Record<string, number> = {
  uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15,
  dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20,
  veintiuno: 21, veintidos: 22, treinta: 30, cuarenta: 40, cuarentaycinco: 45,
  sesenta: 60, noventa: 90, ciento: 100, cien: 100, mil: 1000,
};

export interface Plazo {
  texto: string;
  meses?: number;
  dias?: number;
  anios?: number;
}

/** Devuelve la unidad contenida en una palabra, tolerando restos como "MESESY". */
function unidadDe(palabra: string): "meses" | "dias" | "anios" | null {
  const u = palabra.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  if (u.includes("MES")) return "meses";
  if (u.includes("DIA")) return "dias";
  if (u.includes("ANO")) return "anios";
  return null;
}

/**
 * "SEIS (06) MESES" → 6 meses. "VEINTE (20) DIAS" → 20 días, **no** 20 meses.
 *
 * Respetar la unidad no es menor: el suministro 098 real dice
 * "VEINTE (20) DIAS" y tratarlo como meses infla el plazo seis veces, lo que
 * a su vez desplaza el cálculo de vencimiento y el de ejecución.
 *
 * Orden de preferencia: cifra entre paréntesis (así lo escribe el formato
 * oficial), cifra suelta, letra.
 */
export function plazoDe(texto: string): Plazo {
  const r: Plazo = { texto };
  const anotar = (n: string | undefined, unidad: string | null) => {
    if (!unidad || n === undefined) return;
    const clave = unidad as keyof Omit<Plazo, "texto">;
    if (r[clave] === undefined) r[clave] = Number(n);
  };

  // 1) "(06) MESES" — la cifra entre paréntesis con la unidad a su lado
  for (const m of texto.matchAll(/\((\d{1,3})\)\s*([A-Za-zÁÉÍÓÚáéíóúñÑ]{2,12})?/g)) {
    anotar(m[1], m[2] ? unidadDe(m[2]) : null);
  }
  if (hay(r)) return r;

  // 2) "6 meses"
  for (const m of texto.matchAll(/(\d{1,3})\s*([A-Za-zÁÉÍÓÚáéíóúñÑ]{2,12})/g)) {
    anotar(m[1], m[2] ? unidadDe(m[2]) : null);
  }
  if (hay(r)) return r;

  // 3) "seis meses"
  for (const m of texto.matchAll(/\b([a-záéíóúñ]{3,15})\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]{2,12})\b/g)) {
    const n = NUMEROS[m[1].toLowerCase()];
    if (n !== undefined) anotar(String(n), m[2] ? unidadDe(m[2]) : null);
  }
  return r;
}

const hay = (r: Plazo) => r.meses !== undefined || r.dias !== undefined || r.anios !== undefined;

const MESES: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
  julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10,
  noviembre: 11, diciembre: 12,
};

/** "TAURAMENA, ENERO 21 DE 2025" / "16 de enero de 2025" → 2025-01-21. */
export function fechaEspanol(texto: string): string | undefined {
  const m = texto.match(
    /\b(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|SETIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s+(\d{1,2})\s+(?:DE|DEL)\s+((?:19|20)\d{2})\b/i,
  );
  if (m) return armar(m[1], m[2], m[3]);

  const m2 = texto.match(/\b(\d{1,2})\s+de\s+([a-záéíóúñ]+)(?:\s+de|\s+del)?\s+((?:19|20)\d{2})\b/i);
  if (m2) return armar(m2[2], m2[1], m2[3]);

  return undefined;
}

const armar = (mes: string, dia: string, anio: string): string | undefined => {
  const n = MESES[mes.toLowerCase()];
  if (!n) return undefined;
  return `${anio}-${String(n).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
};

/* ------------------------------------------------------------------ */
/* Orquestador                                                         */
/* ------------------------------------------------------------------ */

export function extraerCampos(bruto: string): CamposDocumento {
  // Se normaliza aquí y no sólo en el módulo de texto: el extractor puede
  // recibir texto que ya existía en la base (o un volcado de una prueba) y
  // los `|` de las tablas rompen las etiquetas igual.
  const texto = normalizar(bruto);
  if (!texto.trim()) return VACIO;

  const hallazgos: Hallazgo[] = [];
  const resultado: CamposDocumento = { hallazgos };

  /* --- número de contrato --- */
  const numeros = extraerNumeroContrato(texto);
  for (const n of numeros) {
    hallazgos.push({
      campo: "numeroContrato",
      valor: n.numero,
      confianza: n.confianza,
      patron: n.anio ? `contrato-nro-${n.anio}` : "contrato-nro",
    });
  }
  if (numeros.length) {
    // El mejor es el de mayor confianza; a empate gana el que traiga año,
    // porque es el que permite separar "019 de 2025" de "019 de 2024".
    resultado.numeroContrato = numeros.reduce((a, b) =>
      b.confianza > a.confianza || (b.confianza === a.confianza && b.anio && !a.anio) ? b : a,
    );
  }

  /* --- etiquetas de tabla --- */
  const etiquetas: Array<[keyof CamposDocumento, string[], number, ((v: string) => boolean) | undefined]> = [
    ["contratante", ["CONTRATANTE"], 0.95, esNombre],
    ["contratista", ["CONTRATISTA"], 0.95, esNombre],
    ["supervisor", ["SUPERVISOR", "SUPERVISORA"], 0.9, esNombre],
    ["plazoTexto", ["PLAZO"], 0.9, undefined],
    ["objeto", ["OBJETO CONTRACTUAL", "OBJETO"], 0.85, undefined],
  ];

  for (const [campo, nombres, conf, validar] of etiquetas) {
    const h = porEtiqueta(texto, nombres, `etiqueta:${nombres[0]}`, conf, validar);
    if (h) {
      hallazgos.push(h);
      (resultado as unknown as Record<string, unknown>)[campo] = h.valor;
    }
  }

  /* --- valor: pueden coexistir el inicial y el ejecutado --- */
  // Se captura el primer token y no `[^\n]`: en el acta 373 la fila sale como
  // `VALOR DEL CONTRATO 8000000 0.22`, y tomarse hasta el final daba
  // 80000000.22 — un número que no existe en ningún lado.
  const reValor = /\bVALOR\s+(?:INICIAL\s+DEL|DEL)\s*CONTRATO\b\s*:?\s*([^\s\n]{1,40})/gi;
  let mv: RegExpExecArray | null;
  const valores: number[] = [];
  while ((mv = reValor.exec(texto)) !== null) {
    const n = pesosATexto(mv[1]);
    if (n !== null && n > 0) {
      valores.push(n);
      hallazgos.push({
        campo: "valorContrato",
        valor: String(n),
        confianza: /\bVALOR\s+INICIAL\b/i.test(mv[0]) ? 0.95 : 0.9,
        patron: "etiqueta:VALOR DEL CONTRATO",
      });
    }
  }
  if (valores.length) {
    // Si hay varios, el primero es el valor inicial del contrato (aparece
    // antes en el acta); los siguientes son valores ejecutados del periodo.
    resultado.valorContrato = valores[0];
  }

  /* --- plazo --- */
  if (typeof resultado.plazoTexto === "string") {
    // Las celdas del acta en Excel arrastran la fecha serial que hay al lado
    // ("DOS (2) MESESY NUEVE (09) DIAS ) 56536.2794…"); se corta el texto en
    // el final de la última expresión de plazo reconocida.
    const ultima = [...resultado.plazoTexto.matchAll(/\((\d{1,3})\)\s*[A-Za-zÁÉÍÓÚáéíóúñÑ]{2,12}/g)].pop();
    if (ultima?.index !== undefined) {
      resultado.plazoTexto = resultado.plazoTexto.slice(0, ultima.index + ultima[0].length).trim();
    }

    const p = plazoDe(resultado.plazoTexto);
    resultado.plazoMeses = p.meses;
    resultado.plazoDias = p.dias;
  }

  /* --- documento de identidad del contratista --- */
  const cc = /\bC\.?\s?C\.?\s*:?\s*([\d.,]{6,15})\b/i.exec(texto);
  if (cc) {
    resultado.documentoContratista = cc[1];
    hallazgos.push({ campo: "documentoContratista", valor: cc[1], confianza: 0.85, patron: "c.c." });
  }

  /* --- fecha: primero la explícita, luego la de la prosa --- */
  const ciudadFecha = /\bCIUDAD\s+Y\s+FECHA\b\s*:?\s*([^\n]{1,80})/i.exec(texto);
  const fuenteFecha = ciudadFecha?.[1] ?? texto.slice(0, 4000);
  const fecha = fechaEspanol(fuenteFecha) ?? fechaEspanol(texto);
  if (fecha) {
    resultado.fecha = fecha;
    hallazgos.push({
      campo: "fecha",
      valor: fecha,
      confianza: ciudadFecha ? 0.9 : 0.6,
      patron: ciudadFecha ? "etiqueta:CIUDAD Y FECHA" : "prosa",
    });
  }

  /* --- contratista por prosa, si la etiqueta no apareció --- */
  if (!resultado.contratista) {
    const prosa = /\bEntre\s+([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.'-]*(?:\s+[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.'-]*){1,5})\s+en\s+condici[óo]n\s+de\s+contratista\b/i.exec(
      texto,
    );
    if (prosa) {
      const nombre = prosa[1].trim();
      resultado.contratista = nombre;
      hallazgos.push({ campo: "contratista", valor: nombre, confianza: 0.7, patron: "prosa:Entre…contratista" });
    }
  }

  /* --- supervisor por prosa --- */
  if (!resultado.supervisor) {
    const prosa = /\bde\s+la\s+otra\s+([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.'-]*(?:\s+[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ.'-]*){1,5})\s+[\s\S]{0,120}?en\s+condici[óo]n\s+de\s+supervis(?:or|ora)\b/i.exec(
      texto,
    );
    if (prosa) {
      const nombre = prosa[1].trim();
      resultado.supervisor = nombre;
      hallazgos.push({ campo: "supervisor", valor: nombre, confianza: 0.7, patron: "prosa:de la otra…supervisora" });
    }
  }

  return resultado;
}

/** Promedio ponderado de la confianza de todos los hallazgos. */
export function confianzaPromedio(campos: CamposDocumento): number | null {
  if (!campos.hallazgos.length) return null;
  const suma = campos.hallazgos.reduce((a, h) => a + h.confianza, 0);
  return Math.round((suma / campos.hallazgos.length) * 100) / 100;
}
