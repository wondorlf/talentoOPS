# IA ampliada — más casos de uso con opciones **locales** y **APIs gratuitas de Google**

Documento complementario de **TalentoOPS IA** (Hospital de Tauramena, Casanare).
Objetivo: ampliar dónde entra la IA y resolverlo con opciones **sin costo**: modelos **locales**
(Ollama / Transformers.js / OCR libre) o **capas gratuitas** de Google.

> ⚠️ **Nota sobre límites:** las capas gratuitas cambian con frecuencia. Verifica los límites vigentes
> antes de comprometer el proyecto (ver enlaces en la sección 3). Cifras aquí son referenciales a sep-2026.

---

## 1. Cómo decidir: árbol rápido

```
¿El dato es personal / sensible (cédula, título, biometría, salud)?
├─ SÍ  →  procesar LOCAL (Ollama, Transformers.js, Tesseract) o nube con contrato de datos
└─ NO  →  ¿La tarea requiere mucha comprensión de lenguaje?
         ├─ SÍ  →  Gemini API (capa gratuita) o local si el modelo alcanza
         └─ NO  →  reglas + OCR clásico (más barato y determinista)
```

**Regla práctica:** *local para lo sensible y de alto volumen; nube gratuita para lo complejo y de
bajo volumen; reglas para lo determinista.*

---

## 2. Opciones **locales** (sin costo, datos nunca salen del hospital)

| Capacidad | Herramienta | Modelos sugeridos | Uso en TalentoOPS |
|-----------|-------------|-------------------|-------------------|
| LLM de texto | **Ollama** | `llama3.2:3b`, `qwen2.5:7b`, `gemma3`, `phi4-mini`, `mistral` | Redactar actas, resumir informes, clasificar textos |
| LLM con visión | **Ollama** | `llama3.2-vision`, `qwen2.5-vl`, `llava`, `minicpm-v` | Leer carpetas escaneadas y clasificar documentos |
| OCR clásico | **Tesseract**, **PaddleOCR**, **docling** | — | Extraer texto de PDFs/imágenes sin nube |
| Embeddings | **Ollama** | `nomic-embed-text`, `bge-m3` | Búsqueda semántica del expediente, RAG |
| NER / clasificación | **spaCy**, **scikit-learn** | `es_core_news_md` | Detectar entidades (fechas, cargos, instituciones) |
| Voz → texto | **faster-whisper** / Whisper | `whisper-small`, `whisper-medium` | Transcribir comités y audiencias a minutas |
| Inferencia en Node (sin servidor) | **Transformers.js** | ONNX (MiniLM, Whisper, DistilBERT) | Embeddings, clasificación y resumen dentro del backend Node |
| OCR en Node | **tesseract.js** | — | OCR directo en el backend sin instalar binarios |
| Búsqueda vectorial | **MariaDB 11.7+** (`VECTOR`, `VECTOR INDEX`) | — | Guardar embeddings junto a los datos, sin base aparte |

**Ventajas locales:** costo cero por documento, privacidad total (Ley 1581), funciona sin internet,
latencia baja. **Límite:** requieren un equipo con recursos (idealmente con GPU o 16 GB de RAM) y la
calidad de modelos pequeños es menor que la nube.

---

## 3. APIs gratuitas de Google (para prototipar rápido)

| Servicio | Para qué sirve | Capa gratuita (referencial) | Enlace |
|----------|----------------|-----------------------------|--------|
| **Gemini API / AI Studio** | LLM + visión + generación de texto y plantillas | Capa gratuita por modelo (límites de RPM/TPM/RPD) | ai.google.dev/gemini-api/docs/pricing |
| **Cloud Vision API** | OCR, etiquetas, detección de rostros | **Primeras 1.000 unidades/mes gratis** (para siempre) | cloud.google.com/vision/pricing |
| **Document AI** | Extracción estructurada de documentos | Cupos de prueba; verificar por procesador | cloud.google.com/products/document-ai/pricing |
| **Speech-to-Text** | Transcribir audio a texto | ~60 min/mes gratis | cloud.google.com/speech-to-text/pricing |
| **Cloud Translation** | Traducir documentos | ~500.000 caracteres/mes | cloud.google.com/translate/pricing |
| **Natural Language API** | Análisis de sentimiento, entidades | ~5.000 unidades/mes | cloud.google.com/natural-language/pricing |
| **Vertex AI / Gemma** | Modelos abiertos gestionados | Créditos iniciales; Gemma también local | cloud.google.com/vertex-ai/pricing |
| **Google Colab / Kaggle** | Entrenar y probar modelos | GPU gratuita por sesión | colab.research.google.com |
| **Drive + Sheets + Apps Script** | Automatización ligera y almacenamiento | 15 GB gratis | — |
| **Firebase** | Auth + Hosting para el prototipo | Plan Spark gratuito | firebase.google.com/pricing |

> ✅ **Buen combo gratis para el MVP:** `Gemini API` (comprensión y redacción) + `Cloud Vision`
> (OCR de las primeras 1.000 páginas/mes) + `Tesseract.js` local para el resto.

> ⚠️ **Importante con datos reales:** la capa gratuita de Gemini puede usar los datos para mejorar el
> servicio. **No la uses con datos personales reales de contratistas** sin revisar los términos.
> Para producción: modelo **local**, o nube **de pago con contrato de tratamiento de datos**.

---

## 4. Catálogo de **nuevos** casos de uso de IA

### 4.1 Fase precontractual

| # | Caso de uso | Qué hace | Opción sugerida | Dificultad |
|---|-------------|----------|-----------------|:----------:|
| 1 | **OCR inteligente de carpetas** | Convierte carpetas escaneadas en texto | Tesseract.js local → Gemini/Vision si es ilegible | Baja |
| 2 | **Clasificación documental** | Identifica cada documento (cédula, RETHUS, póliza…) | Reglas + embeddings; LLM para casos dudosos | Baja |
| 3 | **Extracción de fechas y vencimientos** | Detecta expedición/vencimiento y alerta | Regex + LLM local (NER) | Baja |
| 4 | **Normalización de datos** | Corrige nombres, títulos e instituciones | LLM local (`qwen2.5:7b`) | Baja |
| 5 | **Perfil estructurado de la hoja de vida** | Resume formación, experiencia y cargos en JSON | Gemini (gratis) o local | Media |
| 6 | **Detección de patrones e inconsistencias** | Experiencia solapada, perfiles duplicados, títulos no verificables | Embeddings + reglas + LLM | Media |
| 7 | **Puntaje de idoneidad vs. perfil requerido** | Ranking de candidatos para un contrato | Embeddings + scoring (scikit-learn) | Media |
| 8 | **Verificación de autenticidad** | Detecta documentos alterados o plantillas repetidas | Hash perceptual + visión | Alta |
| 9 | **Seudonimización / redacción de PII** | Borra datos personales antes de enviar a nube | spaCy + reglas, **local** | Media |
| 10 | **Validación con RETHUS/SECOP** | Cruza con fuentes oficiales | Scraping controlado + IA de comparación | Alta |

### 4.2 Fase contractual

| # | Caso de uso | Qué hace | Opción sugerida | Dificultad |
|---|-------------|----------|-----------------|:----------:|
| 11 | **Búsqueda semántica del expediente** | “¿quién tiene póliza vigente?” sobre todos los documentos | Embeddings + `VECTOR` en MariaDB | Media |
| 12 | **Agente/RAG de normativa** | Chatbot que responde dudas del contratista y de secretaría | Local (Ollama + RAG) por privacidad | Media |
| 13 | **Extracción de cláusulas del contrato** | Saca objeto, valor, plazo, obligaciones | LLM local | Media |
| 14 | **Generación automática de plantillas** | Checklists, actas y cuentas de cobro por perfil/modalidad | LLM (local o Gemini) | Baja |
| 15 | **Sugerencia de actividades y pesos** | Propone actividades para el % de ejecución | LLM | Baja |

### 4.3 Fase de ejecución y cobro

| # | Caso de uso | Qué hace | Opción sugerida | Dificultad |
|---|-------------|----------|-----------------|:----------:|
| 16 | **Revisión de informes** | Verifica coherencia actividades/fechas/soportes | LLM + reglas | Media |
| 17 | **Resumen narrativo del informe** | Texto corto para el supervisor | LLM local | Baja |
| 18 | **Detección de fraude / duplicados** | Cobros repetidos, valores atípicos | Reglas + anomalías (scikit-learn) | Media |
| 19 | **Predicción de riesgo de incumplimiento** | Alerta contratos con riesgo de retraso | Modelo supervisado simple | Alta |
| 20 | **Validación de valores y retenciones** | Cuadra valores, IVA y retenciones | Reglas + LLM | Media |

### 4.4 Fase poscontractual

| # | Caso de uso | Qué hace | Opción sugerida | Dificultad |
|---|-------------|----------|-----------------|:----------:|
| 21 | **Generación del acta** | Prellena el acta con datos y hallazgos | LLM (local o Gemini) | Baja |
| 22 | **Minutas de comités** | Transcribe y resume reuniones | Whisper local | Media |
| 23 | **Borrador de respuesta a hallazgos** | Redacta el oficio de respuesta | LLM local | Media |
| 24 | **Informe gerencial en lenguaje natural** | “Este mes la ejecución fue de 74%…” | LLM sobre los datos | Baja |
| 25 | **Clasificación de PQRS** | Rutea peticiones por tipo y urgencia | Clasificador (Transformers.js) | Baja |

### 4.5 Transversal

| # | Caso de uso | Qué hace | Opción sugerida |
|---|-------------|----------|-----------------|
| 26 | **Accesibilidad (TTS)** | Lee documentos en voz alta | Web Speech API / local |
| 27 | **Traducción de documentos** | Para población indígena o extranjera | Google Translate (capa gratis) |
| 28 | **Detección de duplicados de contratistas** | Detecta la misma persona repetida | Embeddings + fuzzy matching |
| 29 | **Automejora de checklists** | Propone ítems nuevos según hallazgos históricos | LLM + analítica |

---

## 5. Arquitectura **híbrida** (local + nube gratuita)

```
                 ┌──────────────────────────────────────────────┐
   documento →   │  ROUTER DE IA (en el backend Node)           │
                 │  1. ¿Dato sensible?        → LOCAL           │
                 │  2. ¿Volumen alto?         → LOCAL           │
                 │  3. ¿Tarea compleja?       → NUBE GRATUITA   │
                 │  4. ¿Sin internet/API caída?→ LOCAL (fallback)│
                 └───────────────┬───────────────┬──────────────┘
                                 │               │
                     ┌───────────▼──────┐  ┌─────▼────────────────────┐
                     │  LOCAL           │  │  NUBE GRATUITA           │
                     │  Ollama + OCR    │  │  Gemini API / Vision     │
                     │  Transformers.js │  │  (con seudonimización)   │
                     └───────────┬──────┘  └─────┬────────────────────┘
                                 └───────┬───────┘
                                 ┌───────▼────────────┐
                                 │ MariaDB + vectores │
                                 │ + auditoría IA     │
                                 └────────────────────┘
```

---

## 6. Comparativa rápida

| Criterio | Local | Google gratis |
|----------|:-----:|:-------------:|
| Costo | 0 (solo hardware) | 0 hasta el límite |
| Privacidad de datos | ⭐⭐⭐ total | ⭐ depende de términos |
| Calidad en tareas complejas | ⭐⭐ | ⭐⭐⭐ |
| Velocidad | ⭐⭐⭐ | ⭐⭐ (red) |
| Requiere internet | No | Sí |
| Límite de uso | Solo hardware | Cuotas mensuales |
| Ideal para | Datos sensibles, alto volumen | Prototipo, casos complejos |

---

## 7. Cómo probarlo en Node (ejemplos mínimos)

```js
// ── LLM local con Ollama (sin costo, privado) ──────────────────────
const r = await fetch("http://localhost:11434/api/generate", {
  method: "POST",
  body: JSON.stringify({
    model: "qwen2.5:7b",
    prompt: "Resume esta hoja de vida y extrae formación y experiencia en JSON.",
    stream: false
  })
});
const { response } = await r.json();

// ── Gemini API (capa gratuita) ─────────────────────────────────────
import { GoogleGenAI } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const out = await ai.models.generateContent({
  model: "gemini-3-flash",
  contents: "Clasifica este documento: " + textoOcr
});

// ── Embeddings 100% locales con Transformers.js (dentro de Node) ───
import { pipeline } from "@huggingface/transformers";
const embed = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
const vector = await embed("póliza de responsabilidad civil");

// ── OCR local en Node (sin binarios) ───────────────────────────────
import Tesseract from "tesseract.js";
const { data: { text } } = await Tesseract.recognize("carpeta.pdf", "spa");
```

**Búsqueda semántica en MariaDB** (sin base vectorial aparte):

```sql
ALTER TABLE contratista_documento
  ADD COLUMN embedding VECTOR(384) NOT NULL,
  ADD VECTOR INDEX (embedding);

SELECT id, tipo_documento,
       VEC_DISTANCE_COSINE(embedding, ?) AS distancia
FROM contratista_documento
ORDER BY distancia
LIMIT 10;
```

---

## 8. Privacidad y cumplimiento (Ley 1581 de 2012)

1. **Documentos de identidad, títulos y datos de salud → local.** Nunca a una capa gratuita sin consentimiento.
2. **Seudonimizar** antes de cualquier envío a la nube (quitar cédula, nombres, direcciones).
3. **No usar biometría** (comparación de rostro) sin consentimiento explícito y base legal.
4. Registrar en `ia_analisis` **qué modelo procesó cada documento** (local o nube) para auditoría.
5. Preferir, en producción, **modelo local** o nube **de pago con contrato de tratamiento de datos**.

---

## 9. Recomendación para TalentoOPS

| Momento | Estrategia |
|---------|-----------|
| **Prototipo / Demo Day** | Gemini API (gratis) + Tesseract.js para OCR; sin datos reales. |
| **Piloto interno** | Híbrido: Ollama + `qwen2.5:7b` y `llama3.2-vision` local para datos sensibles; Vision API (1.000 págs/mes) para el resto. |
| **Producción** | 100 % local para datos personales; nube de pago con contrato de datos para tareas complejas. |

**Ganancia del enfoque híbrido:** costo casi nulo al inicio, privacidad garantizada en lo sensible y
capacidad de crecer sin rehacer la arquitectura (el *router* decide dónde procesar).
