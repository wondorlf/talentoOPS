# TalentoOPS IA

> **Del folder físico al acta lista: gestión inteligente del contrato OPS en un clic.**
> Plataforma para el ciclo **precontractual → contractual → poscontractual** del talento
> humano por contratos de prestación de servicios — *Hospital de Tauramena, Casanare*.

---

## 1. Qué es este repositorio

| Carpeta | Qué contiene |
|---|---|
| `app/`, `components/`, `lib/` | **La aplicación** (Next.js 15 · TypeScript · Tailwind v4). |
| `prisma/` | Esquema de datos (espejo de `entregable/db/schema.sql`). |
| `docs/` | Documentación técnica del proyecto. |
| `docs/design-system/` | **EGAN Design System** — base de referencia visual de todos los proyectos EGAN. |
| `entregable/` | Entregable académico del Reto de Innovación con IA (PDF, Word, slides, prototipo, plan, DDL). |
| `software II/` | Material de la asignatura (guías y SRS v1.0). |

---

## 2. Puesta en marcha

```bash
npm install
npm run dev          # http://localhost:3000
```

Abrir `http://localhost:3000` → redirige a `/login`. El acceso es **demo**: se elige nombre,
correo y rol, y se crea una sesión en cookie httpOnly de 8 horas.

```bash
npm run build        # build de producción
npm run start        # sirve el build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
```

**No requiere base de datos para arrancar:** la capa de datos corre sobre semilla en memoria
(`lib/data/repositorio.ts`). Ver §4.

---

## 3. Módulos implementados

| Ruta | Módulo | Estado |
|---|---|---|
| `/login` | Acceso por rol (demo) | ✅ |
| `/dashboard` | Panel: KPIs, alertas, contratos en curso, radicaciones | ✅ |
| `/dashboard/radicaciones` | Bandeja de carpetas + filtro y estados | ✅ |
| `/dashboard/radicaciones/[id]` | **Expediente: checklist validado por IA** (semáforo, confianza, aprobar/devolver) | ✅ |
| `/dashboard/contratistas` | Expediente digital con % de completitud | ✅ |
| `/dashboard/contratos` | Contratos por modalidad, ejecución y vigencia | ✅ |
| `/dashboard/informes` | Informes mensuales y % de ejecución | ✅ |
| `/dashboard/cobros` | Cuentas de cobro parciales/finales | ✅ |
| `/dashboard/actas` | Actas + **generación de borrador con IA** | ✅ |
| `/dashboard/checklists` | Checklists diferenciados (médico / asistencial / administrativo) | ✅ |
| `/dashboard/alertas` | Alertas por nivel con filtro | ✅ |
| `/dashboard/configuracion` | Marca, router de IA, usuarios y RBAC | ✅ |

---

## 4. Arquitectura

```
app/                    Next.js App Router (pantallas + API routes)
components/
  ui/                   Primitivas: button, card, input, label, badge, table, dialog, skeleton
  shared/               Compuestas: page-header, data-table, empty-state, kpi-card, alert, status-badge
  layout/               Shell: sidebar, header, app-shell, logo
lib/
  data/                 Tipos + repositorio (HOY: semilla en memoria)
  format.ts             Fechas, moneda, %, semáforo (es-CO)
  navigation.ts         Navegación única filtrada por rol
  sesion.ts             Cookie de sesión httpOnly
  utils.ts              cn()
```

**Principio clave:** la UI **nunca** importa datos inline ni llama a la base de datos directamente.
Todo pasa por `lib/data/repositorio.ts`. Para pasar a MariaDB basta con reimplementar el
cuerpo de esas funciones con Prisma: **no se toca un solo componente**.

Documentación completa en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

---

## 5. Diseño

TalentoOPS es la **implementación de referencia** del EGAN Design System:

- Documento base: [`docs/design-system/EGAN_DESIGN_SYSTEM.md`](docs/design-system/EGAN_DESIGN_SYSTEM.md)
- Tokens: `app/globals.css`
- Componentes: `components/ui/` y `components/shared/`

Resumen: un solo acento `#2563EB`, neutros **slate**, Inter a 14 px, micro-etiquetas en
MAYÚSCULAS, radio 8/12/16 px, elevación `shadow-sm`, sidebar + header blanco, iconos
`lucide-react`, modo claro.

---

## 6. Documentación

| Documento | Contenido |
|---|---|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Estructura, capas, decisiones técnicas, cómo cambiar de mock a BD. |
| [`docs/FLUJOS.md`](docs/FLUJOS.md) | Flujo de usuario precontractual → poscontractual. |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Fases y pendientes. |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | Historial de cambios del proyecto. |
| [`docs/SRS_DELTA.md`](docs/SRS_DELTA.md) | Estado de los RF/RNF y desfase con el SRS v1.0. |
| [`docs/design-system/EGAN_DESIGN_SYSTEM.md`](docs/design-system/EGAN_DESIGN_SYSTEM.md) | Sistema de diseño unificado EGAN. |
| [`entregable/docs/Documentacion_Proyecto.md`](entregable/docs/Documentacion_Proyecto.md) | **Documento maestro** del proyecto (v2.0). |
| [`entregable/docs/Plan_Desarrollo_Node_MariaDB.md`](entregable/docs/Plan_Desarrollo_Node_MariaDB.md) | Plan técnico original — **histórico**, sin modificar. |
| [`software II/README.md`](software%20II/README.md) | Índice del material de la asignatura y del SRS. |
| `software II/srs/SRS_TalentoOPS_IA_v1.0.pdf` | Requisitos de software (ISO 29148). |

---

## 7. Seguridad y cumplimiento

- Sesión en cookie **httpOnly + SameSite=Lax + Secure en producción**, 8 h de duración.
- RBAC con 7 roles; la navegación y las vistas se filtran por rol en `lib/navigation.ts`.
- Toda acción de escritura debe registrar auditoría (usuario, entidad, acción, anterior/nuevo).
- **Human-in-the-loop:** la IA sugiere; el funcionario valida y firma.
- Datos personales sensibles: cifrado en tránsito y en reposo, minimización de datos,
  seudonimización antes de enviar a la nube. **Ley 1581 de 2012** (Colombia).

---

## 8. Stack

Next.js 15 · React 19 · TypeScript · Tailwind CSS v4 (CSS-first) · shadcn/ui sobre Radix ·
TanStack Query · react-hook-form + zod · sonner · lucide-react · Prisma + MariaDB 11 (fase 2).
