# TalentoOPS IA — Changelog

Formato: `## [x.y.z] — YYYY-MM-DD`. Historial de cambios del proyecto.

---

## [0.2.0] — 2026-10-12

Actualización de documentación. Sin cambios de código.

### Added
- `docs/CHANGELOG.md` — este archivo.
- `software II/README.md` — índice del material de la asignatura.
- `docs/SRS_DELTA.md` — diferencias entre el SRS v1.0 (ISO 29148) y lo implementado
  (arquitectura, estado de RF-01…RF-14 y RNF-01…RNF-05, controles de seguridad, riesgos
  y plan de la próxima versión del SRS).

### Removed
- `Solucion_Reto_IA_Talento_Humano_Tauramena.md` de la raíz: era un **duplicado exacto**
  (mismo SHA-256) de `entregable/docs/Solucion_Reto_IA_Talento_Humano_Tauramena.md`,
  que es la ubicación canónica.

### Changed
- `entregable/docs/Documentacion_Proyecto.md` → **v2.0**: ubicación del repositorio, stack
  implementado, módulos con su estado, tabla de cambios respecto del plan original, seguridad,
  cómo reproducir y estado de la IA.
- `entregable/README.md`: índice con stack actual e histórico y enlace a la aplicación real.
- `entregable/docs/Plan_Desarrollo_Node_MariaDB.md`: marcado como **histórico** con enlace a la
  arquitectura implementada (el contenido se conserva intacto).

---

## [0.1.0] — 2026-10-12

Primera versión de la aplicación y del sistema de diseño.

### Added
- **Repositorio unificado** en `C:\egan_projects\talentoOPS`: `entregable/`, `software II/`,
  `.git` y los PDF/MD fuente, migrados desde `C:\Users\mono-\Downloads\nuevas tecnologias`
  (se dejaron los scripts temporales y `__pycache__` en el origen).
- **EGAN Design System v1.0** (`docs/design-system/EGAN_DESIGN_SYSTEM.md` + `CHANGELOG.md`)
  y su índice global en `C:\egan_projects\DESIGN_SYSTEM.md`.
- **Aplicación Next.js 15** con React 19, TypeScript y Tailwind v4 (CSS-first).
  16 rutas / 10 módulos:
  panel · radicaciones · expediente con checklist IA · contratistas · contratos · informes ·
  cuentas de cobro · actas (generación IA) · checklists · alertas · configuración.
- **Capa de componentes** en tres niveles:
  - `components/ui/`: button, card, input/select/textarea, label, badge, table, dialog, skeleton.
  - `components/shared/`: page-header, data-table, empty-state, kpi-card, alert, status-badge.
  - `components/layout/`: sidebar, header, app-shell, logo.
- **Sesión** en cookie httpOnly de 8 h con resolución en el servidor (`lib/sesion.ts`,
  `app/api/sesion/route.ts`, guard en `app/dashboard/layout.tsx`).
- **RBAC** con 7 roles y navegación filtrada (`lib/navigation.ts`).
- **Capa de datos** con repositorio único (`lib/data/repositorio.ts`) sobre semilla en memoria,
  lista para sustituir por Prisma sin tocar la UI.
- Checklists diferenciados en TypeScript (`lib/data/checklists.ts`), espejo del seed SQL.
- `prisma/schema.prisma`: espejo Prisma de `entregable/db/schema.sql`.
- Documentación técnica: `docs/ARQUITECTURA.md`, `docs/FLUJOS.md`, `docs/ROADMAP.md`,
  `README.md`, `.env.example`.

### Changed
- **Stack unificado con los proyectos EGAN hermanos.** El plan original proponía Fastify +
  Knex + BullMQ + Redis + MinIO; se implementó **Next.js App Router + Prisma**, con una sola
  pieza de infraestructura y la misma curva de mantenimiento que `egan-semacore`, `EGAN-RX`
  y `egan-docs`. El modelo de datos y los checklists se conservaron sin cambios.
- `components/ui/button.tsx`: corregido el fallo de Radix `Slot` al combinar `asChild` con el
  nodo del spinner (`Slot failed to slot onto its children`).
- `eslint.config.mjs`: `next-env.d.ts` agregado a los ignores (contiene un triple-slash
  reference generado por Next.js).

### Notes
- El modo oscuro queda **preparado pero desactivado** en `app/globals.css`, igual que en los
  cuatro proyectos hermanos.
- Pendientes priorizados en `docs/ROADMAP.md` (Fase 1: MariaDB, argon2, guard por ruta,
  subida de archivos, auditoría de escritura).
