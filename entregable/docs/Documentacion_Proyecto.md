# TalentoOPS IA — Documentación del proyecto

**Documento maestro** · Reto de Innovación con IA · Nuevas Tecnologías (Ingeniería de Sistemas)
**Caso:** Gestión y automatización del talento humano por contratos de prestación de servicios (OPS)
— **Hospital de Tauramena, Casanare**.

**Versión:** 2.0 · **Última actualización:** 12/10/2026 · **Reemplaza a:** v1.0 (30/09/2026)

> **Qué cambió en la 2.0:** el proyecto dejó de ser sólo un entregable conceptual y pasó a ser
> un **repositorio con aplicación implementada**. Se unificó el stack con los proyectos EGAN
> hermanos (Next.js en lugar de Fastify) y se incorporó un **sistema de diseño común**.
> El detalle de los cambios está en `../../docs/CHANGELOG.md`.

---

## 1. Resumen ejecutivo

El Hospital de Tauramena gestiona parte de su talento humano con **contratos OPS** (pago por horas,
por actividades o monto fijo mensual). El proceso es manual y disperso: carpetas físicas escaneadas,
**checklists diferenciados** (médico, asistencial, administrativo) sin control central, informes y
**cuentas de cobro** por correo, cálculo manual del **% de ejecución** y **actas** redactadas a mano.

**TalentoOPS IA** es una plataforma web que cubre el ciclo **precontractual → contractual →
poscontractual**, usando IA para leer, clasificar, validar y redactar, con enfoque
**human-in-the-loop** (la IA sugiere; el funcionario valida y firma).

**Estado actual:** aplicación base funcional con 10 módulos, sin base de datos conectada.
Corre con `npm run dev` y datos de demostración.

---

## 2. Ubicación y estructura del repositorio

```
C:\egan_projects\talentoOPS\
├── app/  components/  lib/  hooks/     ← LA APLICACIÓN
├── prisma/schema.prisma                ← esquema MariaDB (fase 2)
├── docs/                               ← documentación técnica (fuente canónica)
│   ├── ARQUITECTURA.md
│   ├── FLUJOS.md
│   ├── ROADMAP.md
│   ├── CHANGELOG.md
│   └── design-system/                  ← EGAN Design System (base para todos los proyectos EGAN)
├── entregable/                         ← entregable académico (PDF, Word, slides, DDL, planes)
├── software II/                        ← material de la asignatura (guías y SRS v1.0)
└── README.md                           ← índice y puesta en marcha
```

> **Nota:** este documento vive en `entregable/docs/` porque forma parte del entregable
> académico. La documentación **técnica de la aplicación** está en `docs/` y es la que
> permanece actualizada.

---

## 3. Qué contiene el proyecto

### 3.1 Aplicación (nuevo en la 2.0)

| Área | Implementación |
|---|---|
| Framework | **Next.js 15** (App Router) + React 19 + TypeScript |
| Estilos | **Tailwind CSS v4** (CSS-first, sin `tailwind.config.ts`) |
| Componentes | shadcn/ui sobre Radix + `lucide-react` + `sonner` |
| Estado servidor | TanStack Query |
| Sesión | Cookie **httpOnly** de 8 h, resuelta en el servidor |
| Datos | Repositorio en `lib/data/repositorio.ts` (hoy semilla en memoria; mañana Prisma) |
| Base de datos | **MariaDB 11** vía Prisma (esquema listo en `prisma/schema.prisma`) |
| Diseño | **EGAN Design System v1.0** (`docs/design-system/`) |

**Módulos:** panel · radicaciones + expediente con checklist IA · contratistas · contratos ·
informes · cuentas de cobro · actas (generación IA) · checklists · alertas · configuración.

### 3.2 Entregable académico

| Ruta | Descripción |
|------|-------------|
| `pdf/Respuestas_Reto_IA_TalentoOPS.pdf` | Respuestas del taller (9 etapas + criterios + Demo Day). |
| `word/Respuestas_Reto_IA_TalentoOPS.docx` | Versión Word editable. |
| `pdf/respuestas.html` | Fuente HTML del PDF y del Word. |
| `slides/demo_day.html` · `slides/Demo_Day_TalentoOPS.pdf` | Presentación del Demo Day. |
| `demo/index.html` | Prototipo navegable original (radicación → acta → tableros). |
| `docs/Solucion_Reto_IA_Talento_Humano_Tauramena.md` | Respuestas base del reto. |
| `docs/Plan_Desarrollo_Node_MariaDB.md` | **Plan original** (histórico; ver §6). |
| `docs/IA_Ampliada_Local_y_Google_Gratis.md` | 29 casos de uso de IA: local y APIs gratuitas. |
| `db/schema.sql` | Modelo de datos MariaDB (21 tablas). |
| `db/seed_checklists.sql` | Roles, tipos de personal y checklists diferenciados. |

---

## 4. Problema y usuarios

**Problema:** ausencia de un expediente digital único y de validación automática en la
contratación OPS.

| Rol | Necesita | Estado en la app |
|-----|----------|:----------------:|
| Contratista OPS | Cargar soportes y conocer el estado de su cobro | ⏳ Fase 3 |
| Secretaría | Radicar y digitalizar sin reprocesos | ✅ |
| Talento Humano | Verificar checklists por tipo de personal y vencimientos | ✅ |
| Supervisor | Revisar informe / % de ejecución y firmar el acta | ✅ |
| Jurídico | Validar legalidad, pólizas y soportes | ✅ |
| Gerencia | Indicadores y alertas | ✅ |
| Admin / TI | Configurar tipos, checklists y usuarios | ✅ |

---

## 5. Producto y ciclo cubierto

**Nombre:** TalentoOPS IA · **Tagline:** *“Del folder físico al acta lista.”*

1. **Radicación:** subida de carpeta → OCR + clasificación → validación del checklist del perfil.
2. **Contrato:** modalidad (horas / actividades / monto fijo) y programación de actividades.
3. **Ejecución:** el contratista carga soportes → se calcula el **% de ejecución**.
4. **Cobro:** informe y cuenta de cobro (parcial/final) con revisión de coherencia.
5. **Acta:** generación automática prellenada → validación y firma humana.
6. **Poscontractual:** expediente digital, alertas de vencimiento y liquidación.

Detalle paso a paso por rol en `docs/FLUJOS.md`.

---

## 6. Cambios respecto del plan original

El `docs/Plan_Desarrollo_Node_MariaDB.md` (v1, 30/09/2026) proponía **Fastify + Knex + BullMQ + Redis
+ MinIO**. Se decidió converger con la arquitectura de los proyectos EGAN hermanos.

| Componente | Plan original (v1) | Implementado (v2) | Motivo |
|---|---|---|---|
| API | Fastify (servidor separado) | **Next.js Route Handlers** | Un solo deploy, un solo lenguaje, menos infraestructura y menos mantenimiento. |
| Acceso a datos | Knex.js | **Prisma** | Tipado automático y migraciones; ya usado en los 4 proyectos hermanos. |
| Frontend | React / Next.js | **Next.js 15 App Router** | Sin cambio. |
| Cola de trabajos | BullMQ + Redis | **Pendiente** (fase 2) | No es necesaria en el MVP; se evalúa al conectar la capa IA. |
| Documentos | MinIO / S3 | **Pendiente** (fase 1) | Requerido cuando se habilite la subida real de carpetas. |
| Auth | JWT | **Cookie httpOnly de sesión** | Menor superficie de ataque para una app con SSR. |
| Reportes | Puppeteer/handlebars | **Pendiente** (fase 3) | |

El modelo de datos y los checklists del plan **se conservaron sin cambios** y son la base de
`prisma/schema.prisma`.

---

## 7. Dónde entra la IA

| Función | Estado |
|---|---|
| OCR + clasificación documental | Diseñada · pendiente de implementar |
| Validación de checklists por tipo de personal | Diseñada · interfaz lista |
| Extracción de datos de informes (NLP) | Diseñada |
| Generación del acta | **Interfaz lista** (simulación con latencia) |
| Detección de inconsistencias y anomalías | Diseñada |
| Alertas predictivas de vencimiento | **Implementadas** (semáforo por fecha) |

**Principio de diseño (no negociable):** la IA devuelve siempre
`sugerencia + confianza + evidencia`. Por debajo del umbral configurable (85 % por defecto)
el ítem pasa a revisión manual. La IA nunca firma, aprueba ni paga.

Catálogo completo de 29 casos de uso y opciones locales/gratuitas en
`docs/IA_Ampliada_Local_y_Google_Gratis.md`.

---

## 8. Seguridad y protección de datos

- Sesión en cookie **httpOnly + SameSite=Lax + Secure en producción**, 8 horas.
- RBAC con 7 roles; la navegación se filtra por rol (`lib/navigation.ts`).
- Auditoría modelada (`Auditoria` en Prisma): usuario, entidad, acción, anterior/nuevo.
- Cifrado en tránsito y en reposo, minimización de datos, seudonimización antes de enviar
  a la nube. Cumplimiento de la **Ley 1581 de 2012** (Colombia).

**Pendiente:** argon2 para contraseñas, rate limiting, CSRF, guard de rol por ruta y cifrado
del almacenamiento de documentos. Detalle en `docs/ROADMAP.md`.

---

## 9. Cómo usar y reproducir

```bash
cd C:\egan_projects\talentoOPS
npm install
npm run dev          # http://localhost:3000
```

El acceso es **demo**: se elige nombre, correo y rol; no valida credenciales todavía.

```bash
npm run build        # build de producción
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
```

**Regenerar el PDF de respuestas** (requiere Chrome):
```bash
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
"$CHROME" --headless=new --disable-gpu --no-pdf-header-footer \
  --print-to-pdf="entregable/pdf/Respuestas_Reto_IA_TalentoOPS.pdf" \
  "file:///$(pwd -W)/entregable/pdf/respuestas.html"
```

**Cargar la base de datos** (MariaDB, fase 2):
```bash
mysql -u root -p < entregable/db/schema.sql
mysql -u root -p talentops < entregable/db/seed_checklists.sql
```

---

## 10. Documentación del repositorio

| Documento | Contenido |
|---|---|
| `README.md` | Índice general y puesta en marcha. |
| `docs/ARQUITECTURA.md` | Estructura, capas, decisiones técnicas, migración a BD. |
| `docs/FLUJOS.md` | Flujo de usuario por rol a lo largo del ciclo. |
| `docs/ROADMAP.md` | Fases y pendientes priorizados. |
| `docs/CHANGELOG.md` | Historial de cambios del proyecto. |
| `docs/SRS_DELTA.md` | Estado de los RF/RNF y desfase con el SRS v1.0. |
| `software II/README.md` | Índice del material de la asignatura y del SRS. |
| `docs/design-system/EGAN_DESIGN_SYSTEM.md` | Sistema de diseño unificado EGAN. |
| `C:\egan_projects\DESIGN_SYSTEM.md` | Índice global del Design System para todos los proyectos EGAN. |

---

## 11. Estado y próximos pasos

**Hecho:** repositorio unificado · EGAN Design System v1.0 · aplicación Next.js con 10 módulos
· sesión y RBAC · expediente con checklist IA · generación de acta · esquema Prisma ·
documentación técnica completa.

**Siguiente (Fase 1 — MVP real):**
1. Conectar MariaDB y reimplementar el repositorio con Prisma.
2. Autenticación real con argon2 y rate limiting.
3. Guard de rol por ruta (middleware).
4. Subida de archivos cifrada.
5. Auditoría de escritura en todas las acciones.

Plan completo en `docs/ROADMAP.md`.

---

## 12. Métricas de éxito

| Métrica | Meta |
|---------|-----:|
| Tiempo radicación → acta | Reducir ≥ 60 % |
| Errores en % de ejecución | Reducir ≥ 90 % |
| Documentos faltantes no detectados | ≈ 0 |
| Contratos con expediente digital completo | 100 % |
| Satisfacción de usuarios | ≥ 80 % |

---

## 13. Referencias verificadas

- Gemini API — precios y capa gratuita: `ai.google.dev/gemini-api/docs/pricing`
- Cloud Vision API — 1.000 unidades/mes gratis: `cloud.google.com/vision/pricing`
- Document AI — precios: `cloud.google.com/products/document-ai/pricing`
- Ley 1581 de 2012 — protección de datos personales (Colombia).

> Los límites de las capas gratuitas cambian con el tiempo: verificar antes de comprometer el proyecto.
