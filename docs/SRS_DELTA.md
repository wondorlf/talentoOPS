# Desfase entre el SRS v1.0 y la implementación

**SRS base:** `../software II/srs/SRS_TalentoOPS_IA_v1.0.pdf` (ISO 29148)
**Propósito:** dejar explícito dónde la implementación difiere del documento de requisitos, para
que el SRS pueda llevarse a una v1.1 sin reescribirlo desde cero.

> El SRS es un entregable de curso con fecha propia y **no se modifica retroactivamente**.
> Los cambios de este documento se proyectan en la próxima versión del SRS.

---

## 1. Desfase de arquitectura

El SRS describía el stack del plan original (`entregable/docs/Plan_Desarrollo_Node_MariaDB.md`).

| Ítem | SRS v1.0 | Implementado | ¿Pasa a v1.1? |
|---|---|---|---|
| API | Fastify (servidor Node separado) | **Next.js Route Handlers** (App Router) | Sí — §5.1 |
| Acceso a datos | Knex.js sobre MariaDB | **Prisma** sobre MariaDB 11 | Sí — §5.1 y §6 |
| Frontend | React / Next.js | **Next.js 15 + React 19** | Sí (nombres y versiones) |
| Estilos | Tailwind | **Tailwind v4 CSS-first** (sin `tailwind.config.ts`) | Sí |
| Cola de trabajos | BullMQ + Redis | **No implementada**; aún no es necesaria para el MVP | Sí — nota de supuesto |
| Documentos | MinIO / S3 compatible | **No implementado** | Sí — como pendiente explícito |
| Reportes | Puppeteer / Handlebars | **No implementado** | Sí — como pendiente explícito |
| Base de datos | MariaDB | **Aún no conectada**; la app corre con repositorio en memoria | Sí |

> **Causa del cambio:** unificar el stack con los proyectos EGAN hermanos
> (`egan-semacore`, `EGAN-RX`, `egan-docs`, `egan-tecman`), todos sobre Next.js + Prisma,
> reduciendo infraestructura y curva de mantenimiento.
>
> **Sin cambio:** el modelo de datos (21 tablas) y los checklists diferenciados del SRS se
> conservaron **sin modificaciones** y son la base de `../prisma/schema.prisma`.

---

## 2. Estado de los requisitos funcionales

| RF | Nombre | Estado | Comentario |
|----|--------|:------:|------------|
| RF-01 | Gestionar usuarios y roles | 🟡 Parcial | Hay 7 roles modelados y la navegación se filtra por rol. Falta CRUD de usuarios y guard de rol por ruta. |
| RF-02 | Iniciar y cerrar sesión | 🟡 Parcial | Sesión en cookie httpOnly de 8 h con resolución en el servidor. El login es **demo** (sin validación de credenciales ni argon2). |
| RF-03 | Radicar carpeta del contratista | 🟡 Parcial | Flujo, modelo y checklist listos; la subida de archivos no está conectada. |
| RF-04 | Clasificar documentos con OCR | ⭕ Diseñada | Pendiente de integrar (ver catálogo IA). |
| RF-05 | Validar checklist del tipo de personal | 🟡 Parcial | Checklist en UI y semilla, diferenciado por perfil (médico / asistencial / administrativo). Falta la validación automática con IA. |
| RF-06 | Registrar contrato y modalidad de pago | 🟡 Parcial | Se crean contratos con modalidad y programación; no hay persistencia. |
| RF-07 | Programar actividades y metas | ⭕ Diseñada | Modelo previsto, interfaz pendiente. |
| RF-08 | Cargar soportes de ejecución | 🟡 Parcial | Estado y avance modelados; subida pendiente. |
| RF-09 | Calcular porcentaje de ejecución | 🟡 Parcial | Se calcula en la app (horas → 1,8/h; actividades → ponderado; monto fijo → avance), pero aún no hay ejecución real que medir. |
| RF-10 | Generar cuenta de cobro | 🟡 Parcial | Vista de cuenta de cobro, conciliación y semáforo de coherencia. |
| RF-11 | Revisar y aprobar la cuenta de cobro | 🟡 Parcial | Interfaz de revisión y estado; falta el flujo de aprobación con persistencia. |
| RF-12 | Generar y firmar el acta de supervisión | 🟡 Parcial | **Generación con IA implementada en interfaz** (simulación con latencia y estado de error). La firma requiere persistencia y firma digital. |
| RF-13 | Generar alertas de vencimiento | 🟢 Implementada | Semáforo por fecha (`vencimientoSemáforo`) con estados por vencer / vencido / cumplido, usado en varios módulos. |
| RF-14 | Consultar tableros e indicadores | 🟡 Parcial | Panel con 5 tarjetas KPI + gráficas de tendencia y distribución. Falta conectar a datos reales. |

**Leyenda:** 🟢 implementada · 🟡 parcial · ⭕ diseñada, sin implementar.

---

## 3. Estado de los requisitos no funcionales

| RNF | Atributo | Estado | Comentario |
|-----|----------|:------:|------------|
| RNF-01 | Eficiencia de desempeño | 🟡 Parcial | SSR + App Router. El objetivo cuantitativo del SRS no se ha medido en una ejecución real. |
| RNF-02 | Usabilidad | 🟡 Parcial | Tailwind, shadcn/ui y design system unificado; la base es responsiva, pero **no se ha hecho prueba con usuarios**. |
| RNF-03 | Seguridad | 🟡 Parcial | Cookie httpOnly + SameSite + Secure en producción, y guard de sesión en el servidor. **Faltan:** argon2, rate limiting, CSRF, guard de rol por ruta y cifrado en reposo. |
| RNF-04 | Fiabilidad (disponibilidad y respaldos) | ⭕ Diseñada | No aplica todavía: la app corre en memoria y no hay base de datos que respaldar. |
| RNF-05 | Mantenibilidad y portabilidad | 🟢 Implementada | TypeScript estricto, ESLint (`lint` y `typecheck` en 0), diseño de componentes en capas y capa de datos aislada tras un repositorio. |

---

## 4. Requisitos de seguridad que deben quedar explícitos en v1.1

El SRS declara el principio general («la IA sugiere, el humano aprueba») pero no todos sus
controles. La referencia canónica es ahora **§14 del EGAN Design System** (v1.1), que
publica **20 controles tierados por nivel de riesgo**:

- **Nivel A (obligatorio siempre):** ocultar API keys, eliminar secretos de Git, BD no
  expuesta al cliente, hashear con **Argon2id** (OWASP: m=19456 KiB, t=2, p=1),
  parametrizar queries, validar inputs y escanear dependencias.
- **Nivel B (sólo con TLS/dominio/proxy):** anti-bots, forzar autenticación, bloquear
  manipulación de campos, cookie `secure`, rate limiting, sanitizar contenido, restringir
  archivos, datos mínimos en respuesta, security headers y forzar HTTPS.
- **Nivel C (rediseño):** Row-Level Security, cifrado de datos sensibles y restringir
  acceso a registros.

> **Por qué hay niveles:** la infraestructura real es PM2 sobre IP sin proxy y sin TLS.
> Aplicar los 20 a ciegas rompería producción. Detalle y evidencia en §14.2 y §14.6 del
> design system.

Además, en v1.1 conviene dejar escritos:

1. **Cookie de sesión:** `httpOnly + SameSite=Lax`, y `secure` derivado de `APP_URL`,
   **nunca** de `NODE_ENV` — el acceso por IP sobre HTTP es un requisito de EGAN.
2. **Auditoría de escritura** en todas las acciones sobre entidades sensibles
   (modelo `Auditoria` ya existe).
3. **Seudonimización** de los datos enviados a proveedores en la nube.

---

## 5. Riesgos que el SRS no cubría

### 5.1 Riesgos del producto

| Riesgo | Mitigación |
|---|---|
| El OCR sobre documentos escaneados en español de baja calidad da resultados inconsistentes | Umbral de confianza por ítem + revisión manual; no bloquear el flujo por baja confianza. |
| El LLM alucina en datos de fechas, montos o nombres | La IA **nunca** inventa valores críticos: los extrae del documento y los muestra con evidencia; si no hay evidencia, el ítem va a revisión manual. |
| Bloqueo del proceso por IA no disponible | Los módulos operan **sin IA**; la IA es una capa opcional que mejora el flujo, no un requisito para operar. |
| Rechazo de los funcionarios al cambio de proceso | Fase piloto y capacitación antes de retirar el registro en papel. |

### 5.2 Riesgos de seguridad detectados en el parque EGAN (2026-10)

Detectados al validar el impacto de los 20 controles sobre las apps en producción:

| Hallazgo | Dónde | Riesgo |
|---|---|---|
| **Llaves privadas de VPN commiteadas** (`peer2/3/4.key`) | `mikrotik` | **Alto y activo.** Cualquiera con acceso al repo puede usar los túneles. Requiere rotación y purga del historial. |
| **Contraseñas hardcodeadas en los seeds**, repetidas entre proyectos (`1003804743`, `admin123`, `87654321`, `egan.2026`, `maria2026`, `carlos2026`) | `egan-docs`, `EGAN-RX`, `egan-semacore`, `egan-repcontrol`, `egan-soporte` | **Alto.** Credenciales reales de admin en texto claro en Git. |
| **Credenciales fijadas en el código del cliente** | `fe` (`escalartealfa`/`escalartealfa`, `student`/`student`) | **Alto.** Cualquier usuario puede verlas con F12. |
| **Comparación de contraseña inexistente** | `EGAN-RX`, `egan-semacore`, `egan-soporte`, `egan-repcontrol` | **Alto.** El seed hashea pero no hay `compare` en el login; la autenticación no verifica contra la base de datos. |
| Cookie `secure` marcada sin TLS real | `egan-soporte`, `talentoOPS` | **Medio.** Rompía el login al servir por IP. Corregido en talentoOPS (`82bdea7`); pendiente en soporte. |
| SQL crudo | `egan-docs` (3 usos) | **Bajo.** Revisar que no interpolen entrada del usuario. |
| Sin cabeceras de seguridad | las 12 apps | **Medio.** Sin HSTS/CSP/X-Frame-Options. |

> **Nota:** el alcance de este proyecto es documentar y aplicar en **talentoOPS**. Las apps
> hermanas **no se modifican**; los hallazgos se dejan listados para su dueño.

---

## 6. Qué debe llevar la próxima versión del SRS

**v1.1 — mínimo**
- §5.1: stack corregido a Next.js 15 + Prisma + MariaDB 11 (y cola/documentos como pendientes).
- §6: modelo de datos igual, pero referenciando `prisma/schema.prisma` además del DDL SQL.
- Tabla de RF con columna de estado (§2 de este documento).
- §7: los 7 controles de seguridad de §4 de este documento.

**v1.2 — al cerrar la Fase 1**
- Requisitos de subida de archivos (tamaño, tipos, cifrado, retención).
- Requisitos de auditoría con sus campos.
- Umbral de confianza configurable del asistente de IA.
- Requisitos de respaldo y restauración de la base de datos.

**v2.0 — al cerrar la Fase 2**
- Portal del contratista.
- Firma digital de actas.
- Requisitos de disponibilidad medibles (objetivos cuantitativos con criterios de medición).
