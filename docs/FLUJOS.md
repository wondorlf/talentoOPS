# TalentoOPS IA — Flujos de usuario

Recorridos por rol a través del ciclo **precontractual → contractual → poscontractual**.
Cada paso indica: quién actúa, qué ve, qué hace la IA y qué queda auditado.

---

## 0. Mapa del ciclo

```
PRECONTRACTUAL            CONTRACTUAL                  POSCONTRACTUAL
────────────────          ────────────────────────     ─────────────────────────
Radicar carpeta  ──────▶  Crear contrato    ──────▶    Informe mensual
OCR + clasificación       Modalidad de pago            Soportes de actividades
Checklist del perfil      Programación de actividades  % de ejecución
Faltantes / vencidos                                ──▶ Cuenta de cobro
Aprobar / devolver                                  ──▶ Acta (borrador IA)
                                                     ──▶ Firma y archivo
                                                     ──▶ Liquidación + alertas
```

---

## 1. Radicación de carpeta (secretaría)

| # | Quién | Acción | IA |
|---|---|---|---|
| 1 | Secretaría | Sube la carpeta escaneada (PDF/foto) | — |
| 2 | Sistema | — | OCR sobre cada página |
| 3 | Sistema | — | **Clasifica** cada documento y asigna confianza |
| 4 | Sistema | — | Contrasta contra el **checklist del tipo de personal** |
| 5 | Talento Humano | Revisa el expediente (`/dashboard/radicaciones/[id]`) | Sugerencias visibles con semáforo |
| 6 | Talento Humano | **Aprove** o **devuelve con observaciones** | — |

**Pantalla clave:** expediente con checklist. Por cada documento se muestra: nombre,
obligatorio/opcional, estado (validado / pendiente / rechazado / vencido / ilegible),
vencimiento con semáforo y **confianza de la IA**.

**Regla:** si un documento obligatorio está faltante o ilegible, el botón **Aprobar** queda
deshabilitado. Devolver exige observaciones escritas.

**Queda auditado:** usuario, fecha, valor anterior y nuevo de cada validación.

---

## 2. Contrato

1. Se crea desde el contratista aprobado.
2. Se elige la **modalidad**: `HORAS` · `ACTIVIDADES` · `MONTO_FIJO`.
3. Para `ACTIVIDADES` se programa la lista de actividades con su valor.
4. Jurídico valida legalidad, pólizas y soportes con semáforo de riesgos.

---

## 3. Ejecución e informe mensual

| # | Quién | Acción |
|---|---|---|
| 1 | Contratista | Carga los soportes de actividades del período |
| 2 | Sistema | Asocia soportes a actividades y **calcula el % de ejecución** |
| 3 | Contratista | Presenta el informe mensual |
| 4 | Supervisor | Revisa informe + soportes, valida o rechaza |

**Detección de anomalías (IA):** actividades sin soporte, % que no cuadra con el valor,
cobros duplicados, informes de períodos anteriores reutilizados.

---

## 4. Cuenta de cobro

1. El sistema arma la cuenta de cobro **parcial** o **final** a partir del informe validado.
2. Se verifica la coherencia: `valor` ↔ `actividades` ↔ `% ejecución`.
3. Estado: `BORRADOR → RADICADA → EN_VALIDACION → PAGADA | GLOSADA`.
4. Si se glosa, queda la incidencia vinculada al informe y al contrato.

---

## 5. Acta de supervisión

1. El supervisor pulsa **Generar acta con IA** (`/dashboard/actas`).
2. La IA redacta un borrador con: datos del contrato, partes, período, % de ejecución,
   valor, avances y validaciones.
3. El supervisor **edita** el borrador. Todo cambio queda registrado.
4. Firmas en cadena: supervisor → jurídico (si aplica).
5. Estado: `BORRADOR → PENDIENTE_FIRMA → FIRMADA | ANULADA`.

> **Human-in-the-loop:** ninguna acta se firma automáticamente. La IA propone texto;
> la responsabilidad es del funcionario.

---

## 6. Poscontractual

- Archivo del expediente digital con búsqueda por contratista, contrato o radicado.
- Alerta de **liquidación** al terminar la vigencia.
- Alerta de **vencimiento de documentos** (RETHUS, EPS, ARL, pólizas, títulos):
  - ≤ 30 días → `POR_VENCER` (ámbar)
  - ≤ 7 días → `ALERTA` (naranja)
  - vencido → `VENCIDO` (rojo)

---

## 7. Tablero de gerencia

- Contratos por modalidad y por dependencia.
- % de ejecución consolidado.
- Alertas críticas abiertas.
- Tiempo promedio **radicación → acta** (métrica objetivo: reducir ≥ 60 %).

---

## 8. Experiencia transversal

| Situación | Cómo se comporta la interfaz |
|---|---|
| Cargando | Skeleton con la forma real del contenido. Nunca un spinner de pantalla completa. |
| Sin registros | Estado vacío con icono + texto + **acción de salida**. |
| Error | Bloque rojo con mensaje en español + botón **Reintentar**. |
| Filtros sin resultado | Estado vacío distinto + **Limpiar filtros**. |
| Acción larga (IA) | Barra de progreso con etapa visible (`Redactando borrador…`). |
| Acción destructiva | Modal de confirmación con las consecuencias explicadas. |
| Éxito | Toast en la esquina superior derecha, en pasado y concreto. |
