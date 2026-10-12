# Entregable — TalentoOPS IA

Reto de Innovación con IA · Nuevas Tecnologías (Ingeniería de Sistemas)
**Caso:** Gestión y automatización del talento humano por contratos OPS — Hospital de Tauramena, Casanare.

> Esta carpeta es el **entregable académico** del proyecto. La **aplicación** vive en la raíz
> del repositorio (`app/`, `components/`, `lib/`) y su documentación técnica en `../docs/`.

---

## Contenido

| Ruta | Descripción |
|------|-------------|
| `pdf/Respuestas_Reto_IA_TalentoOPS.pdf` | **PDF con las respuestas del taller** (las 9 etapas + criterios + Demo Day). 12 págs. |
| `word/Respuestas_Reto_IA_TalentoOPS.docx` | **Word editable** con la respuesta del taller. |
| `pdf/respuestas.html` | Fuente HTML del PDF y del Word. |
| `slides/demo_day.html` | Presentación del **Demo Day** (6 diapositivas, navegación con ← →). |
| `slides/Demo_Day_TalentoOPS.pdf` | Versión PDF de la presentación. |
| `demo/index.html` | **Prototipo navegable original**: radicación → checklist IA → cuentas de cobro → acta → tableros. |
| `docs/Documentacion_Proyecto.md` | **Documento maestro** del proyecto (v2.0). |
| `docs/Plan_Desarrollo_Node_MariaDB.md` | Plan técnico original (**histórico** — ver «Plan original» abajo). |
| `docs/IA_Ampliada_Local_y_Google_Gratis.md` | Catálogo ampliado de IA: opciones **locales** (Ollama, Transformers.js, OCR libre) y **APIs gratuitas de Google**. |
| `docs/Solucion_Reto_IA_Talento_Humano_Tauramena.md` | Respuestas base del reto. |
| `tools/html_to_docx.py` | Script para regenerar el Word desde el HTML. |
| `db/schema.sql` | Modelo de datos completo para **MariaDB** (21 tablas). |
| `db/seed_checklists.sql` | Roles, tipos de personal y **checklists diferenciados** (médico, asistencial, administrativo). |

---

## Cómo usar

**Ver el prototipo original:** abrir `demo/index.html` en el navegador y navegar con el menú lateral
(prueba “Radicación + IA” → “Analizar”, y “Acta del supervisor” → “Generar acta con IA”).

**Ver la aplicación real:** ir a la raíz del repositorio y ejecutar `npm install && npm run dev`
→ `http://localhost:3000`. Instrucciones en `../README.md`.

**Ver la presentación:** abrir `slides/demo_day.html` y usar `←` / `→`.

**Regenerar el PDF de respuestas** (requiere Chrome):
```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="entregable/pdf/Respuestas_Reto_IA_TalentoOPS.pdf" \
  "file:///$(pwd -W)/entregable/pdf/respuestas.html"
```

**Regenerar el Word** (requiere Python + python-docx):
```bash
python entregable/tools/html_to_docx.py
```

**Cargar la base de datos** (MariaDB):
```bash
mysql -u root -p < entregable/db/schema.sql
mysql -u root -p talentops < entregable/db/seed_checklists.sql
```

---

## Stack

| Versión | Stack |
|---|---|
| **Implementada (v2 — actual)** | **Next.js 15 · React 19 · TypeScript · Tailwind v4 · Prisma + MariaDB 11 · shadcn/ui + Radix · TanStack Query · sonner · lucide-react** |
| Original (v1 — plan) | Node.js (Fastify) + MariaDB · frontend React/Next.js · OCR y LLM para la capa de IA · BullMQ/Redis para trabajos en segundo plano · S3/MinIO para documentos |

**Plan original:** `docs/Plan_Desarrollo_Node_MariaDB.md` se conserva **sin modificar** como
registro histórico del diseño inicial. Las diferencias entre ese plan y lo implementado, con su
motivo, están tabuladas en `docs/Documentacion_Proyecto.md` §6.

---

## Relación con el resto del repositorio

```
talentoOPS/
├── app/ components/ lib/     ← aplicación implementada (v2)
├── docs/                     ← documentación técnica actualizada
│   └── design-system/        ← EGAN Design System v1.0
└── entregable/               ← ESTA CARPETA (entregable académico)
```
