# TalentoOPS IA — Plan de desarrollo

> **⚠️ Documento histórico (v1 · 30/09/2026).** Este plan fue el diseño inicial del proyecto.
> Se conserva **sin modificar** como registro académico del reto.
>
> - La **arquitectura implementada** (v2) difiere en API, acceso a datos, auth y cola de
>   trabajos: ver `Documentacion_Proyecto.md` §6 y `../../docs/ARQUITECTURA.md`.
> - La documentación **actualizada** vive en `../../docs/`.
> - El **modelo de datos y los checklists** de este plan sí se conservaron sin cambios y son
>   la base de `../../prisma/schema.prisma`.

**Caso:** automatización del ciclo precontractual, contractual y poscontractual del talento humano
por contratos de prestación de servicios (OPS) — **Hospital de Tauramena, Casanare**.
**Stack objetivo:** **Node.js + MariaDB** (preferencia del equipo).
**Objetivo del documento:** definir interfaz, flujos, arquitectura, modelo de datos, funciones de IA
y el plan de avance por fases.

---

## 1. Alcance y actores

| Rol | Qué hace en el sistema |
|-----|------------------------|
| **Contratista OPS** | Radica su carpeta, carga soportes de actividades y consulta el estado de su cuenta de cobro. |
| **Secretaría** | Recibe y digita/carga la carpeta; el sistema clasifica y valida automáticamente. |
| **Talento Humano** | Revisa checklists por tipo de personal, aprueba requisitos y gestiona vencimientos. |
| **Supervisor** | Revisa informes y soportes, valida el % de ejecución y firma el acta. |
| **Jurídico** | Valida legalidad del contrato, pólizas y soportes. |
| **Gerencia** | Consulta tableros e indicadores; recibe alertas. |
| **Admin/TI** | Configura tipos de contrato, checklists y usuarios. |

**Ciclo cubierto**
`Precontractual` (radicación y verificación) → `Contractual` (contrato, actividades, ejecución) → `Poscontractual` (cuenta de cobro, acta, liquidación, archivo).

---

## 2. Arquitectura técnica (Node + MariaDB)

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (SPA)                                │
│   React / Next.js  ·  Portal contratista  ·  Panel administrativo    │
└───────────────▲──────────────────────────────────────────────────────┘
                │ HTTPS / JWT
┌───────────────┴──────────────────────────────────────────────────────┐
│                    API REST — Node.js (Fastify)                      │
│  · Auth/RBAC        · Contratos        · Checklist engine            │
│  · Documentos       · Ejecución/cobro  · Actas                       │
│  · Orquestador IA   · Notificaciones   · Reportes PDF                │
└──────┬───────────────────────┬───────────────────────┬───────────────┘
       │                       │                       │
┌──────▼─────────┐   ┌─────────▼──────────┐   ┌────────▼───────────────┐
│  MariaDB       │   │  Blob Storage      │   │  Servicios de IA       │
│  (datos+audit) │   │  PDFs/imágenes     │   │  OCR/DocAI + LLM       │
│  InnoDB, JSON  │   │  cifrado (S3/MinIO)│   │  (Azure/Gemini)        │
└────────────────┘   └────────────────────┘   └────────────────────────┘
       ▲                                                  ▲
       └───────── Cola de trabajos (BullMQ + Redis) ──────┘
```

**Decisiones y por qué**

| Componente | Elección | Motivo |
|-----------|----------|--------|
| Runtime | **Node.js 20 LTS** | Un solo lenguaje front/back, ecosistema, async para llamadas a IA. |
| Framework API | **Fastify** (o Express) | Rendimiento, validación con JSON Schema, ecosistema de plugins. |
| Base de datos | **MariaDB 11** | Relacional, JSON, transacciones InnoDB, costos y soporte en el sector público. |
| Acceso a datos | **Knex.js** (migraciones) o **Prisma** | Migraciones versionadas y consultas tipadas. |
| Cola | **BullMQ + Redis** | Procesos largos de OCR/IA en segundo plano con reintentos. |
| Archivos | **MinIO/S3** | Guardar PDFs fuera de la base; cifrado y versionado. |
| Auth | **JWT + RBAC** | Roles del hospital; sesiones con expiración. |
| IA | **Azure Document Intelligence + LLM** | OCR robusto y comprensión de lenguaje natural en español. |
| Reportes | **Puppeteer/handlebars** | Generar acta y cuenta de cobro en PDF desde plantilla. |

---

## 3. Modelo de datos (resumen)

Base de datos `talentops` en MariaDB. Tablas principales (el DDL completo está en `db/schema.sql` y
la carga de checklists en `db/seed_checklists.sql`):

- **Seguridad:** `usuarios`, `roles`, `usuario_rol`, `auditoria`.
- **Terceros:** `contratistas`, `contratista_documento`, `tipo_personal` (médico, asistencial, administrativo).
- **Precontractual:** `checklists`, `checklist_item`, `checklist_evaluacion`, `checklist_resultado`.
- **Contractual:** `contratos` (modalidad: `HORAS` | `ACTIVIDADES` | `MONTO_FIJO`), `contrato_actividad`, `contrato_documento`.
- **Ejecución:** `informe`, `informe_soporte`, `cuenta_cobro`, `cuenta_cobro_detalle`.
- **Poscontractual:** `acta`, `acta_validacion`, `alerta`.
- **IA:** `ia_analisis`, `ia_patron`, `ia_plantilla`.

Todas las tablas con `creado_en`, `actualizado_en`, `creado_por` y borrado lógico (`activo`) para auditoría.

---

## 4. Interfaz propuesta (wireframes)

### 4.1 Portal del contratista

```
┌────────────────────────────────────────────────────────────┐
│  TalentoOPS IA          [Mis contratos ▾]     🔔  Juan P.  │
├────────────────────────────────────────────────────────────┤
│  Contrato OPS-2026-014 · Modalidad: POR ACTIVIDADES        │
│  Estado: EN EJECUCIÓN        Período: Septiembre 2026      │
│                                                            │
│  ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░  72 % de ejecución                  │
│                                                            │
│  [ + Cargar soporte ]   [ Ver mi cuenta de cobro ]         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Actividad          Fecha      Soportes   Estado      │  │
│  │ Capacitación TB   05/09/2026  2 archivos  ✔ Validado │  │
│  │ Informe mensual   28/09/2026  1 archivo   ⏳ En revis.│  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

### 4.2 Panel de Talento Humano (checklist por perfil)

```
┌──────────────────────────────────────────────────────────────┐
│  Carpeta: Ana M. Ríos  ·  Perfil: MÉDICO  ·  Radicado 30/09   │
│  IA clasificó 14 documentos · Confianza promedio 93 %        │
│                                                              │
│  ✔ Cédula            ✔ Título de medicina                   │
│  ✔ RETHUS            ⚠ Póliza RC vencida (12/08/2026)       │
│  ✖ Certificado ARL  — FALTA                                 │
│                                                              │
│  [ Revisar faltantes ]  [ Aprobar ]  [ Devolver al contratista ]│
└──────────────────────────────────────────────────────────────┘
```

### 4.3 Panel del supervisor (acta)

```
┌──────────────────────────────────────────────────────────────┐
│  Cuenta de cobro CC-2026-091 · Contrato OPS-2026-014         │
│  Ejecución calculada: 72 %  ·  Valor a pagar: $4.320.000      │
│                                                              │
│  Observaciones IA: 1 actividad sin soporte (ítem 3)         │
│                                                              │
│  [ Generar acta ]   [ Ajustar % ]   [ Rechazar ]            │
└──────────────────────────────────────────────────────────────┘
```

### 4.4 Tablero de gerencia

Indicadores: contratos por modalidad, % de ejecución promedio, cuentas de cobro pendientes,
documentos vencidos, tiempo promedio de radicación → acta, alertas activas.

---

## 5. Flujos (user flows)

### Flujo A — Radicación precontractual
1. Secretaría crea el contratista y sube la carpeta (PDF/imágenes).
2. Se encola un trabajo de IA → OCR + clasificación documental.
3. El motor de checklists compara contra el perfil (`tipo_personal`) y genera `checklist_resultado`.
4. Se marcan faltantes/vencidos → alerta a Talento Humano y al contratista.
5. Talento Humano aprueba o devuelve.

### Flujo B — Ejecución contractual
1. Se crea el contrato y su programación de actividades.
2. El contratista carga soportes por actividad.
3. La IA asocia cada soporte a la actividad y estima el avance.
4. El backend calcula el **% de ejecución** según la modalidad:
   - `HORAS`: horas soportadas / horas contratadas.
   - `ACTIVIDADES`: actividades cumplidas / actividades contratadas.
   - `MONTO_FIJO`: cumplimiento mensual + actividades obligatorias.

### Flujo C — Cuenta de cobro y acta
1. El contratista genera su informe/cuenta de cobro (parcial/final) con soportes.
2. La IA revisa coherencia (fechas, actividades, valores) y señala inconsistencias.
3. El supervisor valida el % y **genera el acta** (prellenada, editable, firmable).
4. Jurídico valida y se archiva.

### Flujo D — Poscontractual
1. Al cierre, se consolida el expediente digital.
2. Alertas de liquidación y de vencimiento de documentos.
3. Exportación de reportes para auditoría.

---

## 6. Funciones de IA (foco solicitado)

### 6.1 Revisión de hojas de vida y detección de patrones
- **Extracción** de datos de la hoja de vida (formación, experiencia, cargos, fechas, certificados).
- **Cruce** con los requisitos del perfil contratado.
- **Detección de patrones y anomalías:** experiencia que se solapa en fechas, certificados repetidos,
  perfiles duplicados entre contratistas, títulos no verificables, empresas recurrente.
- Salida: puntaje de idoneidad + banderas (🟢 sin hallazgos / 🟡 revisar / 🔴 inconsistencia).

### 6.2 Generación automática de plantillas
- Plantillas de **checklist** por tipo de personal y modalidad de contrato.
- Plantillas de **cuenta de cobro** y **acta** (con marcadores que se llenan con datos del contrato).
- El admin revisa y publica la plantilla generada por IA; queda versionada.

### 6.3 Revisión de informes
- Verifica que cada actividad reportada tenga soporte y corresponda a las fechas del período.
- Calcula el % de ejecución y detecta diferencias entre lo declarado y lo soportado.
- Resume el informe en lenguaje natural para el supervisor.

### 6.4 Otras funciones
- **Asistente conversacional** (agente) para contratistas y secretaría: “¿qué me falta?”, “¿cómo va mi cobro?”.
- **Alertas predictivas** de vencimiento de documentos y contratos.
- **Detección de riesgo de fraude** (cobros duplicados, valores atípicos).

> **Principio human-in-the-loop:** la IA sugiere y prellena; el funcionario aprueba y firma. Toda
> sugerencia se registra en `ia_analisis` para auditoría.

---

## 7. Contratos de API (ejemplos)

```
POST   /api/auth/login
GET    /api/contratistas
POST   /api/contratistas                  # crear + subir carpeta (multipart)
POST   /api/checklists/:id/evaluar        # dispara análisis IA (cola)
GET    /api/contratos?estado=EN_EJECUCION
POST   /api/contratos
POST   /api/contratos/:id/actividades
POST   /api/informes                      # informe mensual del contratista
POST   /api/informes/:id/soportes         # carga de soportes
POST   /api/cuentas-cobro                 # genera cuenta de cobro (parcial/final)
GET    /api/cuentas-cobro/:id/ejecucion   # devuelve % calculado + hallazgos IA
POST   /api/actas                         # genera acta prellenada
POST   /api/actas/:id/firmar
GET    /api/ia/hojas-de-vida/:contratista # análisis de patrones
POST   /api/ia/plantillas                 # genera plantilla con IA
GET    /api/tableros/gerencia
```

---

## 8. Plan de avance por fases (roadmap)

| Fase | Objetivo | Entregable | Duración |
|------|----------|-----------|---------:|
| **F0 · Descubrimiento** | Levantar requisitos reales con los 5 roles y estandarizar checklists | Documento de requisitos + checklists validados | 2 semanas |
| **F1 · MVP Núcleo** | Auth/RBAC, contratistas, contratos, carga de documentos | App Node + MariaDB funcionando | 3 semanas |
| **F2 · Checklist IA** | OCR + clasificación + validación de checklists | Radicación automática con semáforo | 3 semanas |
| **F3 · Ejecución y cobro** | Informes, soportes y cálculo de % por modalidad | Módulo de cuentas de cobro | 3 semanas |
| **F4 · Acta automática** | Generación de acta prellenada y firma | Actas en PDF con trazabilidad | 2 semanas |
| **F5 · IA avanzada** | Patrones en hojas de vida, plantillas y revisión de informes | Módulo de análisis + agente | 3 semanas |
| **F6 · Tableros y alertas** | Indicadores, alertas predictivas y reportes | Tablero de gerencia | 2 semanas |
| **F7 · Piloto y seguridad** | Pruebas con una dependencia, cifrado y auditoría | Piloto en producción controlada | 3 semanas |

**Hitos de validación:** demo funcional por fase, con retroalimentación de usuarios reales.

---

## 9. Seguridad, cumplimiento y riesgos

- **Ley 1581 de 2012 (habeas data):** política de tratamiento, consentimiento, minimización.
- Cifrado **TLS** en tránsito y **AES-256** en reposo (BD y objetos).
- **RBAC** por rol + registros de auditoría de cada acción y de cada salida de IA.
- **Respaldo** diario de MariaDB y versionado de documentos.
- Riesgos: OCR de baja calidad → revisión humana obligatoria; dependencia de proveedor de IA → capa de abstracción; costos por documento → cuotas y caché.

---

## 10. Métricas de éxito

| Métrica | Línea base (actual) | Meta |
|---------|--------------------:|-----:|
| Tiempo de radicación → acta | Días (manual) | Reducir ≥ 60 % |
| Documentos faltantes no detectados | Frecuente | ≈ 0 (detección automática) |
| Errores en % de ejecución | Manual | Reducir ≥ 90 % |
| Satisfacción de usuarios | — | ≥ 80 % |
| Contratos con expediente digital completo | Parcial | 100 % |
