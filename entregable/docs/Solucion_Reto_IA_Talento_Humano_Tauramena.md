# Reto de Innovación con IA — Respuestas diligenciadas

**Asignatura:** Nuevas Tecnologías — Ingeniería de Sistemas
**Caso real:** Gestión y automatización del Talento Humano por contratos de Prestación de Servicios (OPS) — **Hospital de Tauramena, Casanare**
**Entregable:** Concepto de producto + demo (Demo Day de 5 minutos)

---

## 0. Criterios de selección (mínimo 3 de 6)

| # | Condición | ¿Cumple? | Justificación concreta |
|---|-----------|:--------:|------------------------|
| 01 | Afecta a personas reales | ✅ | Afecta a contratistas, secretaría, Talento Humano, supervisores y jurídico del hospital; errores afectan el pago de nómina y la continuidad de servicios de salud. |
| 02 | Solución actual deficiente, limitada o manual | ✅ | Carpetas físicas escaneadas, checklists en papel/Excel, cuentas de cobro e informes por correo y actas elaboradas a mano. |
| 03 | Necesidad concreta | ✅ | Validar requisitos del contratista, recibir soportes, calcular % de ejecución y generar el acta por cada cuenta de cobro. |
| 04 | Puede beneficiarse de una solución tecnológica | ✅ | Digitalización de documentos, validación automática y generación de actas. |
| 05 | La IA puede aportar valor | ✅ | OCR + lenguaje natural para clasificar/validar documentos, detectar inconsistencias y redactar actas. |
| 06 | Puede convertirse en producto real | ✅ | Replicable en cualquier entidad pública que use contratación OPS (alcaldías, ESE, universidades). |

**Condiciones cumplidas: 6 / 6.**

---

## Etapa 01 — PROBLEMA

**A. ¿Qué problema queremos resolver?**
El Hospital de Tauramena gestiona buena parte de su talento humano mediante **contratos por prestación de servicios (OPS)**, con tres modalidades de pago (por horas, por actividades o monto fijo mensual). El proceso es **manual y disperso**: la recepción de hojas de vida y carpetas se hace en físico, se escanea a PDF y se revisa con **checklists diferenciados** (personal médico, asistencial y profesional administrativo) sin control centralizado. Cada mes el contratista presenta su **informe mensual de cobro** (cuentas de cobro parciales y finales) con actividades, soportes y **porcentaje de ejecución**, que el supervisor debe revisar y convertir en una **acta manual** con datos del contrato, avances, porcentajes y validaciones. No existe trazabilidad única entre lo precontractual, contractual y poscontractual.

**B. ¿Quién experimenta este problema?**
- **Secretaría / Recepción:** recibe y organiza carpetas físicas.
- **Talento Humano:** verifica requisitos y checklists por tipo de personal.
- **Supervisores de contrato:** validan informes, soportes y porcentajes de ejecución.
- **Jurídico:** revisa legalidad del contrato, pólizas y soportes.
- **Contratistas (OPS):** no tienen dónde ir cargando sus soportes ni siguen el estado de su cobro.
- **Dirección/Gerencia:** no tiene indicadores consolidados de ejecución ni alertas.

**C. ¿Por qué es importante resolverlo?**
Porque de este proceso **depende el pago oportuno de quienes prestan servicios de salud** y la legalidad de la contratación pública. Errores u omisiones generan retrasos en pagos, hallazgos de auditoría, glosas, contratistas sin pagar y sobrecarga administrativa que resta tiempo a la atención del paciente.

**D. ¿Cómo se resuelve actualmente?**
Carpetas físicas escaneadas a PDF, checklists diligenciados a mano o en Excel, cuentas de cobro e informes enviados por correo o en físico, actas redactadas y firmadas una por una por el supervisor, y archivo en carpetas de red locales.

**E. ¿Qué limitaciones tiene la solución actual?**
- Sin búsqueda ni trazabilidad: encontrar un soporte es lento.
- Checklists aplicados de forma inconsistente (no se detecta lo que falta).
- Cálculo del **% de ejecución** manual y propenso a error.
- Sin alertas de documentos vencidos (RETHUS, títulos, pólizas, cédula, certificados).
- Retrasos en actas y pagos; riesgo jurídico y de auditoría.
- Cero visibilidad para el contratista y para la gerencia.

---

## Etapa 02 — USUARIO

**A. ¿Quién utilizará la solución?**
Los cinco roles del proceso: contratista OPS, secretaría, Talento Humano, supervisor y jurídico (con vista gerencial).

**Mapa del usuario**

| | **Usuario** | **Necesidad** | **Experiencia / dificultad** | **Resultado esperado** |
|---|---|---|---|---|
| 1 | **Contratista OPS** | Cargar soportes y saber cuánto le van a pagar y cuándo | Se desplaza o envía correos; no ve el estado de su cobro | Subir soportes, ver % de ejecución y estado de su cuenta en línea |
| 2 | **Talento Humano** | Verificar automáticamente checklists por tipo de personal | Revisa cientos de PDFs a mano y se le pasan faltantes | Alertas de documentos faltantes/vencidos y carpeta digital ordenada |
| 3 | **Supervisor** | Revisar informe, % de ejecución y firmar el acta | Redacta actas manualmente y de memoria | Acta prellenada con datos del contrato, soportes y hallazgos |
| 4 | **Jurídico** | Verificar legalidad, pólizas y soportes | Revisión tardía al final del proceso | Validación con trazabilidad y semáforo de riesgos |
| 5 | **Secretaría** | Radicar y digitalizar carpetas sin reprocesos | Reescanea y organiza archivos manualmente | Radicación guiada con clasificación automática |

**B. ¿Qué necesita?** Un único lugar digital con checklist por tipo de personal, validación asistida, cálculo del % de ejecución y generación de actas.

**C. ¿Qué dificultad enfrenta?** Información dispersa, documentación física, validaciones repetidas y falta de trazabilidad.

**D. ¿Qué espera obtener?** Menos tiempo administrativo, pagos oportunos, cero faltantes documentales y evidencia auditable.

**E. ¿Qué comportamiento tendría frente a la solución?** Uso recurrente y simple: el contratista entra cada mes; Talento Humano y el supervisor trabajan por tareas y alertas; gerencia consulta tableros.

---

## Etapa 03 — SOLUCIÓN

**Nombre del producto:** **TalentoOPS IA**
**Tagline:** *“Del folder físico al acta lista: gestión inteligente del contrato OPS en un clic.”*

**A. ¿Qué hace?**
Digitaliza y clasifica las carpetas de los contratistas, valida automáticamente los **checklists diferenciados** (médico, asistencial, administrativo), recibe los soportes de actividades, calcula el **% de ejecución** de la cuenta de cobro y **genera el acta del supervisor** con sus datos, avances y validaciones. Cubre el ciclo **precontractual → contractual → poscontractual**.

**B. ¿Cómo funciona?**
1. **Precontractual:** se radica la carpeta (foto/PDF). La IA hace OCR, **clasifica cada documento** y verifica contra el checklist del tipo de personal; marca faltantes o vencidos.
2. **Contractual:** se crea el contrato con su modalidad (horas / actividades / monto fijo) y programación de actividades.
3. **Ejecución:** el contratista sube soportes; la IA los asocia a cada actividad y estima el **% de ejecución**.
4. **Cuenta de cobro:** el sistema arma el informe mensual (parcial o final) y el supervisor lo valida.
5. **Acta:** se **prellena el acta** (datos del contrato, % de ejecución, avances, validaciones, observaciones) lista para firma.
6. **Poscontractual:** se archiva el expediente digital y se generan alertas de liquidación y de vencimiento de documentos.

**C. ¿Qué problema resuelve?** La gestión manual, dispersa y sin trazabilidad del talento humano por OPS.

**D. ¿Qué la hace diferente?**
- Checklists **diferenciados por tipo de personal** validados por IA, no listas genéricas.
- **Actas autogeneradas** con datos reales del contrato y de la ejecución.
- Cubre las **tres modalidades de pago** (horas, actividades, monto fijo).
- Portal para el contratista + tablero para gerencia, sobre un **expediente único digital**.

**E. ¿Qué valor aporta?** Reducción del tiempo administrativo, pagos oportunos y correctos, cumplimiento normativo de la contratación pública y evidencia auditable en todo momento.

---

## Etapa 04 — IA

**A. ¿Qué función específica realizará la IA?**
1. **OCR + clasificación documental:** convertir carpetas escaneadas a texto y clasificar cada documento por tipo (cédula, RETHUS, título, póliza, certificado, etc.).
2. **Validación de checklists:** comparar los documentos detectados contra el checklist del perfil (médico / asistencial / administrativo) y reportar faltantes, vencidos o ilegibles.
3. **Extracción de datos del contrato e informe (NLP):** leer cuentas de cobro, informes y soportes para extraer actividades, fechas, valores, horas y % de ejecución.
4. **Generación del acta (IA generativa):** redactar el borrador del acta con los datos del contrato y de la ejecución.
5. **Detección de inconsistencias / anomalías:** señalar posibles fraudes o errores (actividades sin soporte, % que no cuadra, cobros duplicados).
6. **Alertas predictivas:** avisar vencimientos de documentos y contratos antes de que ocurran.

**B. ¿Por qué esa función necesita IA?**
Porque los insumos son **documentos no estructurados** (PDFs escaneados, fotos de carpetas, texto libre de informes) con gran variabilidad de formatos y redacción. Las reglas fijas fallan; el **procesamiento de lenguaje natural y la visión artificial** pueden entender, clasificar y redactar de forma robusta y escalable, algo que otro tipo de técnica no lograría.

**C. ¿Qué tipo de IA utilizarían? (marcar)**
- ☑ **Procesamiento de lenguaje natural**
- ☑ **Visión artificial** (document AI / OCR inteligente)
- ☑ **Clasificación**
- ☑ **IA generativa** (redacción de actas)
- ☑ **Agentes de IA** (asistente que guía al contratista y a secretaría)
- ☐ Predicción · ☐ Recomendación · ☐ Modelos multimodales · ☐ Ninguna

**Justificación de la elección:** se usan LLM multimodales + modelos de *document intelligence* para leer y entender documentos, y un agente para automatizar tareas repetitivas; la predicción se reserva para alertas de vencimiento.

---

## Etapa 05 — TECNOLOGÍA

**A. ¿Qué modelo utilizarían?**
LLM multimodal con capacidades de visión y OCR (p. ej. **Azure OpenAI GPT-4o / GPT-4.1** o **Google Gemini**) para leer documentos y redactar actas, combinado con un modelo de *document intelligence* (Azure Document Intelligence / AWS Textract / Google Document AI) para OCR y extracción estructurada.

**B. ¿Qué plataforma utilizarían?**
Aplicación **web (navegador)** con portal para contratistas y panel administrativo; desplegable en la nube (Azure / GCP / AWS) o *on-premise* en el hospital por manejo de datos sensibles.

**C. ¿Qué herramientas necesitarían?**
- Backend: **Python (FastAPI)** o **Node.js**; **PostgreSQL** para datos y almacenamiento de objetos (S3/Azure Blob) para PDFs.
- OCR/IA: Azure Document Intelligence + Azure OpenAI.
- Orquestación: n8n / servicios serverless para el flujo del contrato.
- Frontend: React / Next.js.
- Reportes: plantillas de **acta y cuenta de cobro** (PDF/Word) + **Power BI** para tableros.
- Seguridad: cifrado en reposo/tránsito, roles y registros de auditoría (RBAC).

**D. ¿Por qué las seleccionaron?**
Por criterio técnico: procesamiento robusto de **español y documentos escaneados**, bajo costo por documento, facilidad de integración con el ecosistema del hospital, y cumplimiento de **protección de datos** por tratarse de información sensible de contratistas (Ley 1581 de Colombia).

---

## Etapa 06 — DATOS

**A. ¿Qué datos necesita?**
Hojas de vida, documentos de identificación, títulos y certificados, RETHUS, pólizas, contratos y sus modalidades, programación de actividades, informes mensuales, soportes de actividades, cuentas de cobro, actas y datos de los roles.

**B. ¿De dónde provienen?** Carpetas físicas escaneadas, correos de contratistas, supervisores, archivo contractual del hospital y sistemas externos (SECOP, RETHUS, ARL/EPS).

**C. ¿Quién los proporciona?** El contratista, Talento Humano, secretaría, supervisores y jurídico.

**D. ¿Cómo se almacenan?** En una **base de datos relacional** (contratos, usuarios, checklists, estados) + **almacenamiento de objetos cifrado** para los PDFs, con expediente único por contratista.

**E. ¿Cómo se protegen?** Cifrado en tránsito (TLS) y en reposo, control de acceso por roles, seudonimización de identificadores, registros de auditoría y cumplimiento de la Ley 1581 de 2012 (habeas data) y de la política de tratamiento de datos del hospital.

**F. ¿La IA realmente necesita todos esos datos?** **No.** La IA recibe solo lo necesario para su tarea (documentos a clasificar, texto del informe, datos del contrato). Datos sensibles no requeridos se excluyen; se prioriza minimización de datos.

---

## Etapa 07 — ARQUITECTURA (lienzo)

```
┌──────────────┐     ┌───────────────────────┐     ┌────────────────────────────┐
│  USUARIOS    │     │  INTERFAZ (Web)        │     │  BACKEND (API + Orquestador)│
│ Contratista  │───▶ │ Portal contratista ·   │───▶ │ Reglas de negocio ·         │
│ T.Humano     │     │ Panel admin · Tablero  │     │ Checklists · Estados ·      │
│ Supervisor   │◀─── │ de gerencia            │◀─── │ Cálculo % ejecución         │
│ Jurídico     │     └───────────────────────┘     └──────────────┬─────────────┘
└──────────────┘                                                  │
                                        ┌─────────────────────────┼─────────────────────────┐
                                        ▼                         ▼                         ▼
                              ┌──────────────────┐   ┌──────────────────────┐   ┌──────────────────┐
                              │  CAPA IA         │   │  BASE DE DATOS       │   │  RESULTADO       │
                              │ OCR / Vision     │   │ PostgreSQL +         │   │ Acta prellenada  │
                              │ NLP / LLM        │──▶│ Blob Storage (PDFs)  │──▶│ % ejecución      │
                              │ Clasificación    │   │ cifrado + auditoría  │   │ Alertas/Tableros │
                              │ Agente IA        │   └──────────────────────┘   └──────────────────┘
                              └──────────────────┘
```

**Flujo de información:** El contratista o secretaría sube la carpeta → la capa IA hace OCR, clasifica y valida checklist → los datos se guardan cifrados → el contratista carga soportes → el backend calcula % de ejecución → la IA genera el borrador del acta → el supervisor valida y firma → todo queda archivado para seguimiento poscontractual.

---

## Etapa 08 — VALIDACIÓN

| # | Pregunta | Evidencia / argumento |
|---|----------|------------------------|
| 01 | ¿El problema realmente existe? | Sí: contratación OPS masiva en el hospital, carpetas físicas y actas manuales cada mes; se evidencia en los reprocesos que reportan secretaría y supervisores. |
| 02 | ¿Existe un usuario dispuesto a utilizarla? | Sí: contratistas (quieren pagos oportunos), Talento Humano y supervisores buscan reducir carga operativa. Validar con entrevistas a 5–10 usuarios. |
| 03 | ¿La solución aporta valor? | Reduce tiempo de revisión y evita pagos incorrectos o retrasados; valor medible en horas/acta. |
| 04 | ¿La IA es realmente necesaria? | Sí para documentos no estructurados (OCR/NLP) y para redactar actas; los cálculos y reglas se hacen con lógica tradicional. |
| 05 | ¿Qué pasa si la IA se equivoca? | Diseño **human-in-the-loop**: el supervisor revisa y firma; la IA sugiere, no decide. Toda salida es editable y trazable. |
| 06 | ¿Qué riesgos existen? | Datos personales sensibles, falsos positivos/negativos, dependencia de OCR en documentos ilegibles, cumplimiento normativo. Mitigación: cifrado, auditoría, validación humana. |
| 07 | ¿Qué información necesita? | Contratos, carpetas, informes, soportes y cuentas de cobro (ver Etapa 06). |
| 08 | ¿Es técnicamente viable? | Sí: OCR/document AI y LLM son tecnologías maduras; se puede iniciar con un MVP de una sola dependencia. |
| 09 | ¿Podría convertirse en producto real? | Sí: aplica a cualquier entidad pública con contratación OPS (alcaldías, ESE, universidades, gobernaciones). |
| 10 | ¿Qué tendría que cambiar para escalarla? | Múltiples entidades y roles, integración con SECOP/nómina, infraestructura en la nube con seguridad certificada y modelos de costo por documento. |

---

## Etapa 09 — DEMO

**A. ¿Qué van a construir?**
- ☑ **Prototipo de interfaz** (portal contratista + panel administrativo)
- ☑ **Flujo de usuario** completo (radicación → validación → cobro → acta)
- ☑ **Prueba con IA** (OCR real sobre una carpeta escaneada y generación de un acta)
- ☑ **Simulación de arquitectura** (diagrama funcional)
- ☐ Prototipo funcional básico completo (alcance del MVP)

**B. Herramientas sugeridas:** ChatGPT / Claude / Gemini (prototipado y generación de textos), **Figma** (interfaz), **Lovable/v0** (prototipo web), **GitHub** (código).

**C. Nuestra demo mostrará…**
1. Se sube una **carpeta PDF de un médico** → la IA la clasifica y arroja el checklist con faltantes y vencimientos.
2. El contratista carga **soportes de actividades** y el sistema calcula el **% de ejecución**.
3. El supervisor pulsa **“Generar acta”** y aparece el **acta prellenada** con datos del contrato, avances y validaciones.
4. Tablero de gerencia con contratos por modalidad y alertas.

---

## Demo Day — Guion de 5 minutos (1 min por bloque)

| Bloque | Tiempo | Mensaje |
|--------|:------:|---------|
| 01 Problema | 1 min | El hospital gestiona el talento humano por OPS con carpetas físicas y actas manuales: lento, con errores y sin trazabilidad. |
| 02 Solución | 1 min | **TalentoOPS IA**: del folder físico al acta lista, cubriendo precontractual, contractual y poscontractual. |
| 03 IA | 1 min | OCR + NLP clasifican y validan los checklists, calculan % de ejecución y redactan el acta; humano valida y firma. |
| 04 Demo | 1 min | Mostrar el flujo en vivo (carpeta → checklist → % → acta). |
| 05 Valor | 1 min | Menos reprocesos, pagos oportunos, cumplimiento y evidencia auditable. |

**Cierre:** terminar con el **valor**, no con la tecnología.

---

## La pregunta final

> Si mañana nos dieran los recursos para construirlo, ¿qué sería lo primero que tendríamos que resolver?

**Respuesta:** **la seguridad y el tratamiento de datos personales sensibles** (Ley 1581) y la **calidad/estandarización de las carpetas y checklists**, porque sin datos confiables ni cumplimiento normativo ninguna IA puede operar de forma válida en una entidad de salud pública. En paralelo, definir el **MVP** sobre una sola dependencia para validar valor antes de escalar.
