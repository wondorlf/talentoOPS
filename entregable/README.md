# Entregable — TalentoOPS IA

Reto de Innovación con IA · Nuevas Tecnologías (Ingeniería de Sistemas)
**Caso:** Gestión y automatización del talento humano por contratos OPS — Hospital de Tauramena, Casanare.

## Contenido

| Ruta | Descripción |
|------|-------------|
| `pdf/Respuestas_Reto_IA_TalentoOPS.pdf` | **PDF con las respuestas del taller** (las 9 etapas + criterios + Demo Day). |
| `word/Respuestas_Reto_IA_TalentoOPS.docx` | **Word editable** con la respuesta del taller (mismo contenido que el PDF). |
| `pdf/respuestas.html` | Fuente HTML del PDF y del Word. |
| `slides/demo_day.html` | Presentación del **Demo Day** (6 diapositivas, navegación con ← →). |
| `slides/Demo_Day_TalentoOPS.pdf` | Versión PDF de la presentación (una página por diapositiva). |
| `demo/index.html` | **Prototipo navegable**: radicación → checklist IA → cuentas de cobro → acta → tableros. |
| `docs/Plan_Desarrollo_Node_MariaDB.md` | Plan de desarrollo: interfaz, flujos, roadmap, funciones de IA. |
| `docs/IA_Ampliada_Local_y_Google_Gratis.md` | Catálogo ampliado de IA: opciones **locales** (Ollama, Transformers.js, OCR libre) y **APIs gratuitas de Google**. |
| `docs/Documentacion_Proyecto.md` | **Documento maestro** del proyecto: resumen, inventario, arquitectura, estado y próximos pasos. |
| `tools/html_to_docx.py` | Script para regenerar el Word desde el HTML. |
| `db/schema.sql` | Modelo de datos completo para **MariaDB**. |
| `db/seed_checklists.sql` | Roles, tipos de personal y **checklists diferenciados** (médico, asistencial, administrativo). |

## Cómo usar

**Ver el prototipo:** abrir `demo/index.html` en el navegador y navegar con el menú lateral
(prueba “Radicación + IA” → “Analizar”, y “Acta del supervisor” → “Generar acta con IA”).

**Ver la presentación:** abrir `slides/demo_day.html` y usar `←` / `→`.

**Regenerar el PDF de respuestas** (requiere Chrome):
```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="entregable/pdf/Respuestas_Reto_IA_TalentoOPS.pdf" \
  "file:///$(pwd -W)/entregable/pdf/respuestas.html"
```

**Cargar la base de datos** (MariaDB):
```bash
mysql -u root -p < entregable/db/schema.sql
mysql -u root -p talentops < entregable/db/seed_checklists.sql
```

## Stack propuesto
Node.js (Fastify) + MariaDB · frontend React/Next.js · OCR y LLM para la capa de IA ·
BullMQ/Redis para trabajos en segundo plano · S3/MinIO para documentos.
