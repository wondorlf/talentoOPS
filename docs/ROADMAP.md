# TalentoOPS IA — Roadmap

Estado al **12/10/2026**: aplicación base funcional, sin base de datos.
Historial de cambios en [`CHANGELOG.md`](./CHANGELOG.md) · desfase con el SRS en [`SRS_DELTA.md`](./SRS_DELTA.md).

---

## ✅ Fase 0 — Fundación (completada)

- [x] Repositorio unificado en `C:\egan_projects\talentoOPS` (entregable + software II + app).
- [x] EGAN Design System v1.0 documentado (`docs/design-system/`).
- [x] Scaffolding Next.js 15 + TypeScript + Tailwind v4 + React 19.
- [x] Tokens de diseño en `app/globals.css`.
- [x] Primitivas UI: `button`, `card`, `input`/`select`/`textarea`, `label`, `badge`, `table`, `dialog`, `skeleton`.
- [x] Compuestas: `page-header`, `data-table`, `empty-state`, `kpi-card`, `alert`, `status-badge`.
- [x] Shell: sidebar por rol + header blanco + drawer móvil.
- [x] Sesión en cookie httpOnly + ruta protegida.
- [x] 10 módulos con los 4 estados de datos (cargando / vacío / error / éxito).
- [x] Expediente con checklist IA, semáforo y confianza.
- [x] Generación de borrador de acta con IA (simulada).
- [x] Checklists diferenciados (médico / asistencial / administrativo).
- [x] Esquema Prisma para MariaDB.
- [x] Documentación técnica: `ARQUITECTURA.md`, `FLUJOS.md`, `ROADMAP.md`, `CHANGELOG.md`.
- [x] Documento maestro del entregable actualizado a **v2.0** (`entregable/docs/Documentacion_Proyecto.md`).
- [x] `SRS_DELTA.md`: estado de RF-01…RF-14 y RNF-01…RNF-05 frente al SRS v1.0.
- [x] `README.md` en `software II/` (índice del material de la asignatura).

---

## 🚧 Fase 1 — MVP real (próxima)

Prioridad por valor al usuario.

| # | Tarea | Por qué |
|---|---|---|
| 1 | **Conectar MariaDB** (reimplementar `lib/data/repositorio.ts` con Prisma) | Sin esto no hay datos reales. |
| 2 | **Seed completo**: roles, usuarios, tipos de personal, checklists, contratos de ejemplo | Permite probar con datos creíbles. |
| 3 | **Autenticación real**: argon2 + verificación de contraseña + rate limiting | El login actual es demo. |
| 4 | **Guard de rol por ruta** (middleware) | Hoy sólo se filtra la navegación, no el acceso directo por URL. |
| 5 | **Subida de archivos** (PDF/fotos) a almacenamiento de objetos cifrado | Requisito del flujo de radicación. |
| 6 | **Auditoría de escritura** en todas las acciones | Obligatorio para auditoría pública. |

> **Documentación pendiente en esta fase:** publicar el **SRS v1.1** con el stack corregido,
> la columna de estado de los RF/RNF y los 20 controles de seguridad tierados. El plan está en
> [`SRS_DELTA.md`](./SRS_DELTA.md) §6; la referencia de seguridad es **§14 del EGAN Design System**.
>
> Al conectar la base de datos hay que pasar la **checklist de seguridad Nivel A**
> (§14.7 del design system): Argon2id, sin secretos en el repo, sin SQL crudo,
> `zod` en toda escritura y `npm audit` revisado.

---

## 📅 Fase 2 — Capa de IA

| # | Tarea | Nota |
|---|---|---|
| 7 | Router de IA local/nube (Ollama + Gemini) con seudonimización | Implementar el patrón `sugerencia + confianza + evidencia`. |
| 8 | OCR con `tesseract.js` (español) | Fallback local sin binarios. |
| 9 | Clasificación documental contra el checklist del perfil | Devolver confianza por documento. |
| 10 | Extracción NLP de informes y cuentas de cobro | Actividades, fechas, valores, % ejecución. |
| 11 | Detección de anomalías | Actividades sin soporte, % inconsistente, cobros duplicados. |
| 12 | Generación real del acta (plantilla + LLM) | Salida editable con diff trazable. |

---

## 📅 Fase 3 — Operación

| # | Tarea |
|---|---|
| 13 | Portal del contratista (subir soportes, ver estado del cobro) |
| 14 | Generación de PDF (acta, cuenta de cobro) desde plantillas |
| 15 | Notificaciones por correo (glosas, faltantes, vencimientos) |
| 16 | Tablero de gerencia con gráficos (recharts) |
| 17 | Exportación a Excel de listados |
| 18 | Modo oscuro (tokens ya preparados en `globals.css`) |

---

## 🔧 Deuda técnica / pendientes detectados

| Item | Detalle |
|---|---|
| Pantalla 404 | `radicaciones/[id]` devuelve el boundary en el cliente; el SSR responde 200 con skeleton. Migrar la validación del `id` a un Server Component para devolver 404 real. |
| `tailwind.config.ts` muerto | `egan-docs` tiene un config v3 inerte. Borrarlo al migrar ese proyecto. |
| Proyectos hermanos | Aplicar la migración del Design System según `docs/design-system/EGAN_DESIGN_SYSTEM.md` §11.1 (orden sugerido: tecman → RX → semacore → docs). |
| Pruebas | No hay tests todavía. Empezar con vitest sobre `lib/format.ts` y `lib/data/repositorio.ts`. |

---

## 📊 Métricas de éxito

| Métrica | Meta |
|---|---:|
| Tiempo radicación → acta | reducir ≥ 60 % |
| Errores en el % de ejecución | reducir ≥ 90 % |
| Documentos faltantes no detectados | ≈ 0 |
| Contratos con expediente digital completo | 100 % |
| Satisfacción de usuarios | ≥ 80 % |
