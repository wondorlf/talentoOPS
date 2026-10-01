# TalentoOPS IA — Documentación del proyecto

**Documento maestro** · Reto de Innovación con IA · Nuevas Tecnologías (Ingeniería de Sistemas)
**Caso:** Gestión y automatización del talento humano por contratos de prestación de servicios (OPS)
— **Hospital de Tauramena, Casanare**.
**Última actualización:** 30/09/2026.

---

## 1. Resumen ejecutivo

El Hospital de Tauramena gestiona parte de su talento humano con **contratos OPS** (pago por horas,
por actividades o monto fijo mensual). El proceso es manual y disperso: carpetas físicas escaneadas,
**checklists diferenciados** (médico, asistencial, administrativo) sin control central, informes y
**cuentas de cobro** por correo, cálculo manual del **% de ejecución** y **actas** redactadas a mano.

**TalentoOPS IA** es una plataforma web (Node.js + MariaDB) que cubre el ciclo
**precontractual → contractual → poscontractual**, usando IA para leer, clasificar, validar y redactar,
con enfoque **human-in-the-loop** (la IA sugiere; el funcionario valida y firma).

---

## 2. Inventario de entregables

| Ruta | Tipo | Descripción |
|------|------|-------------|
| `pdf/Respuestas_Reto_IA_TalentoOPS.pdf` | PDF | Respuestas del taller (9 etapas + criterios + Demo Day). 12 págs. |
| `pdf/respuestas.html` | Fuente | HTML origen del PDF. |
| `slides/demo_day.html` | Presentación | 6 diapositivas del Demo Day (navegación ← →). |
| `slides/Demo_Day_TalentoOPS.pdf` | PDF | Versión imprimible de la presentación. |
| `demo/index.html` | Prototipo | App navegable: radicación → checklist IA → cobro → acta → tableros. |
| `docs/Solucion_Reto_IA_Talento_Humano_Tauramena.md` | Documento | Respuestas base del reto. |
| `docs/Plan_Desarrollo_Node_MariaDB.md` | Documento | Plan técnico: interfaz, flujos, API, roadmap. |
| `docs/IA_Ampliada_Local_y_Google_Gratis.md` | Documento | Catálogo ampliado de IA: local y APIs gratuitas. |
| `db/schema.sql` | SQL | Modelo de datos MariaDB. |
| `db/seed_checklists.sql` | SQL | Roles, tipos de personal y checklists diferenciados. |
| `README.md` | Índice | Guía de uso del entregable. |

---

## 3. Problema y usuarios

**Problema:** ausencia de un expediente digital único y de validación automática en la contratación OPS.

**Usuarios y necesidad:**

| Rol | Necesita |
|-----|----------|
| Contratista OPS | Cargar soportes y conocer el estado de su cobro. |
| Secretaría | Radicar y digitalizar sin reprocesos. |
| Talento Humano | Verificar checklists por tipo de personal y vencimientos. |
| Supervisor | Revisar informe/% de ejecución y firmar el acta. |
| Jurídico | Validar legalidad, pólizas y soportes. |
| Gerencia | Indicadores y alertas. |

---

## 4. Producto

**Nombre:** TalentoOPS IA · **Tagline:** *“Del folder físico al acta lista.”*

**Flujo principal**
1. **Radicación:** se sube la carpeta → OCR + clasificación → validación del checklist del perfil.
2. **Contrato:** modalidad (horas / actividades / monto fijo) y programación de actividades.
3. **Ejecución:** el contratista carga soportes → se calcula el **% de ejecución**.
4. **Cobro:** informe y cuenta de cobro (parcial/final) con revisión de coherencia.
5. **Acta:** generación automática prellenada → validación y firma.
6. **Poscontractual:** expediente digital, alertas de vencimiento y liquidación.

---

## 5. Dónde entra la IA

### 5.1 Funciones base
- OCR + clasificación documental.
- Validación de checklists por tipo de personal.
- Análisis de patrones en hojas de vida.
- Extracción de datos de informes (NLP).
- Generación automática de plantillas.
- Revisión de informes y coherencia de soportes.
- Detección de inconsistencias y anomalías.
- Alertas predictivas de vencimiento.

### 5.2 Ampliación (ver `IA_Ampliada_Local_y_Google_Gratis.md`)
29 casos de uso por fase, con opciones **locales** (Ollama, Transformers.js, Tesseract/PaddleOCR,
embeddings, Whisper, vectores en MariaDB) y **APIs gratuitas de Google** (Gemini API, Cloud Vision
—1.000 unidades/mes gratis—, Speech-to-Text, Translation, Natural Language, Document AI).

### 5.3 Principio de diseño
**Human-in-the-loop** + **router de IA** que decide procesar local o en nube según sensibilidad,
volumen y disponibilidad. Enfoque de privacidad: datos personales **locales**; seudonimización antes
de cualquier envío a la nube. Cumplimiento de la **Ley 1581 de 2012**.

---

## 6. Arquitectura y tecnología

| Capa | Elección |
|------|----------|
| Frontend | React / Next.js (portal contratista + panel admin) |
| Backend | **Node.js + Fastify** |
| Base de datos | **MariaDB** (con soporte de vectores 11.7+) |
| Acceso a datos | Knex.js o Prisma (migraciones) |
| Cola de trabajos | BullMQ + Redis |
| Documentos | S3 / MinIO (cifrado) |
| IA | Local (Ollama / Transformers.js) + nube gratuita (Gemini / Vision) |
| Reportes | Plantillas PDF (acta, cuenta de cobro) |

```
Usuarios → Interfaz web → Backend (API + orquestador)
                              ├── Capa IA (router local/nube)
                              ├── MariaDB + almacenamiento
                              └── Resultados: acta, % ejecución, alertas, tableros
```

Detalle completo en `Plan_Desarrollo_Node_MariaDB.md`.

---

## 7. Modelo de datos

Tablas principales (DDL en `db/schema.sql`): `usuarios`, `roles`, `usuario_rol`, `contratistas`,
`tipo_personal`, `contratista_documento`, `checklists`, `checklist_item`, `checklist_evaluacion`,
`checklist_resultado`, `contratos`, `contrato_actividad`, `informes`, `informe_soporte`,
`cuentas_cobro`, `cuenta_cobro_detalle`, `actas`, `acta_validacion`, `ia_analisis`, `ia_patron`,
`ia_plantilla`, `alertas`, `auditoria`.

**Checklists diferenciados** (semilla en `db/seed_checklists.sql`):
- **Médico:** hoja de vida, cédula, título, RETHUS, tarjeta profesional, especialidad, EPS, ARL, póliza, experiencia, seguridad social, curso de soporte vital.
- **Asistencial:** hoja de vida, cédula, diploma técnico/auxiliar, EPS, ARL, experiencia, seguridad social, bioseguridad, vacunación.
- **Administrativo:** hoja de vida, cédula, título, tarjeta profesional, EPS, ARL, experiencia, póliza, seguridad social, antecedentes.

---

## 8. Cómo usar y reproducir

**Prototipo:** abrir `demo/index.html` (menú lateral; probar “Radicación + IA” y “Acta del supervisor”).

**Presentación:** abrir `slides/demo_day.html` (← / →).

**Regenerar el PDF de respuestas:**
```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="entregable/pdf/Respuestas_Reto_IA_TalentoOPS.pdf" \
  "file:///$(pwd -W)/entregable/pdf/respuestas.html"
```

**Base de datos:**
```bash
mysql -u root -p < entregable/db/schema.sql
mysql -u root -p talentops < entregable/db/seed_checklists.sql
```

**Entorno local de IA (opcional):** instalar Ollama (`winget install Ollama.Ollama`) y descargar
`qwen2.5:7b` (texto) y `llama3.2-vision` (visión); o usar `tesseract.js` vía npm sin binarios.

---

## 9. Estado actual y próximos pasos

**Hecho y guardado:** respuestas del reto (PDF), presentación, prototipo navegable, plan de
desarrollo, catálogo ampliado de IA, modelo de datos y checklists, y esta documentación.

**Pendiente (siguientes iteraciones):**
1. Implementar el backend MVP en Node + MariaDB (auth, contratos, radicación).
2. Implementar el router de IA (Ollama local + fallback a Gemini).
3. Integrar OCR local (`tesseract.js`) y validación de checklists.
4. Construir el frontend React con los flujos del prototipo.
5. Desplegar un entorno de piloto y aplicar pruebas con usuarios reales.

---

## 10. Métricas de éxito

| Métrica | Meta |
|---------|-----:|
| Tiempo radicación → acta | Reducir ≥ 60 % |
| Errores en % de ejecución | Reducir ≥ 90 % |
| Documentos faltantes no detectados | ≈ 0 |
| Contratos con expediente digital completo | 100 % |
| Satisfacción de usuarios | ≥ 80 % |

---

## 11. Referencias verificadas

- Gemini API — precios y capa gratuita: `ai.google.dev/gemini-api/docs/pricing`
- Cloud Vision API — 1.000 unidades/mes gratis: `cloud.google.com/vision/pricing`
- Document AI — precios: `cloud.google.com/products/document-ai/pricing`
- Ley 1581 de 2012 — protección de datos personales (Colombia).

> Los límites de las capas gratuitas cambian con el tiempo: verificar antes de comprometer el proyecto.
