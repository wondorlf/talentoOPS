# TalentoOPS IA — Arquitectura

**Objetivo del documento:** explicar cómo está construida la aplicación, por qué está
construida así, y exactamente qué hay que tocar para evolucionarla (BD, IA, despliegue).

---

## 1. Principios rectores

| Principio | Traducción concreta en el código |
|---|---|
| **Robustez** | Tipado estricto en TypeScript, validación con zod en la frontera (API), manejo explícito de los 4 estados de datos. |
| **Estabilidad** | Sin estado global ad-hoc: React Query para datos de servidor, cookies httpOnly para sesión, componentes sin efectos ocultos. |
| **Poco mantenimiento** | Una sola fuente de verdad por cosa: navegación (`lib/navigation.ts`), formatos (`lib/format.ts`), estados (`components/shared/status-badge.tsx`), tokens (`app/globals.css`). |
| **Flujo intuitivo** | Menú agrupado por *ciclo de vida* (Operación → Ejecución y cobro → Control), lenguaje del dominio (radicado, cuenta de cobro, acta), nunca lenguaje técnico. |
| **Diseño uniforme** | EGAN Design System v1.0 — ver `docs/design-system/EGAN_DESIGN_SYSTEM.md`. |
| **Human-in-the-loop** | La IA sugiere (clasificación, confianza, borrador de acta); el funcionario valida, corrige y firma. Todo queda auditado. |

---

## 2. Estructura de carpetas

```
talentoOPS/
├── app/
│   ├── layout.tsx              Fuente Inter, idioma es, Providers
│   ├── globals.css             Tokens del EGAN Design System (única hoja de estilos)
│   ├── providers.tsx           React Query + Toaster (sonner)
│   ├── page.tsx                Redirect → /dashboard
│   ├── login/page.tsx          Acceso por rol (demo)
│   ├── api/sesion/route.ts     POST crea sesión · DELETE la cierra
│   └── dashboard/
│       ├── layout.tsx          Resuelve la sesión (server) y monta el AppShell
│       ├── page.tsx            Panel
│       ├── contratistas/       Expediente digital
│       ├── contratos/          Contratos y modalidades
│       ├── radicaciones/       Bandeja + /[id] expediente con checklist IA
│       ├── informes/           Informes mensuales
│       ├── cobros/             Cuentas de cobro
│       ├── actas/              Actas + generación IA
│       ├── checklists/         Checklists por tipo de personal
│       ├── alertas/            Alertas por nivel
│       └── configuracion/      Marca, router IA, usuarios
├── components/
│   ├── ui/                     Primitivas (button, card, input, label, badge, table, dialog, skeleton)
│   ├── shared/                 page-header, data-table, empty-state, kpi-card, alert, status-badge
│   └── layout/                 sidebar, header, app-shell, logo
├── lib/
│   ├── data/tipos.ts           Tipos de dominio (espejo del DDL)
│   ├── data/repositorio.ts     ⭐ ÚNICA puerta de acceso a datos
│   ├── data/checklists.ts      Checklists diferenciados
│   ├── format.ts               Fecha, moneda, %, semáforo, iniciales (es-CO)
│   ├── navigation.ts           Navegación filtrada por rol
│   ├── sesion.ts               Cookie httpOnly
│   └── utils.ts                cn()
├── hooks/use-datos.ts          Envoltura de React Query + mensajes de error en español
├── prisma/schema.prisma        Esquema MariaDB (fase 2)
└── entregable/, software II/   Material académico (no compila con la app)
```

### Regla de dependencias

```
app/  →  components/  →  lib/
  └──────────────┘           (nunca al revés)
```

`lib/` no importa de `components/` ni de `app/`. `components/` no importa de `app/`.
Esto permite mover una pantalla sin romper los componentes, y viceversa.

---

## 3. Flujo de una petición

```
Pantalla (client component)
   │  useDatos(["contratistas"], listarContratistas)
   ▼
hooks/use-datos.ts          ← política única de caché, reintentos y timeout
   ▼
lib/data/repositorio.ts     ← HOY: semilla en memoria con latencia simulada
   ▼                        ← MAÑANA: Prisma → MariaDB
Pantalla renderiza uno de 4 estados: cargando | vacío | error | datos
```

`components/shared/data-table.tsx` centraliza los cuatro estados para todas las tablas:
skeleton con la altura real del layout, empty state con acción de salida, y bloque de
error con botón **Reintentar**.

---

## 4. Cómo pasar de la semilla a MariaDB

La aplicación **ya no depende de la base de datos** para arrancar. El cambio se hace
enteramente dentro de `lib/data/repositorio.ts`:

1. `npm install` (Prisma ya está en `devDependencies`).
2. Crear `.env.local` desde `.env.example` con `DATABASE_URL`.
3. `npx prisma db push` (o migraciones con `prisma migrate`).
4. `npm run db:seed` → carga roles, tipos de personal y los 3 checklists.
5. Reescribir el cuerpo de cada función del repositorio:

```ts
// antes
export async function listarContratistas(): Promise<Contratista[]> {
  await latencia();
  return [...contratistas];
}

// después
export async function listarContratistas(): Promise<Contratista[]> {
  return prisma.contratista.findMany({ where: { activo: true }, orderBy: { apellidos: "asc" } });
}
```

**No hay que tocar ningún componente.** Los tipos de `lib/data/tipos.ts` pueden sustituirse
por los generados de Prisma manteniendo los nombres de campo.

---

## 5. Seguridad

| Capa | Implementación |
|---|---|
| Sesión | Cookie `talentops_sesion`, **httpOnly**, `SameSite=Lax`, `Secure` en producción, 8 h. |
| Protección de rutas | `app/dashboard/layout.tsx` lee la cookie en el **servidor** y redirige a `/login`. |
| Autorización | `lib/navigation.ts` filtra los ítems por rol. Falta añadir guard por ruta (ver roadmap). |
| Validación | zod en `/api/sesion`. Todas las APIs nuevas deben validar el cuerpo con zod. |
| Auditoría | Modelo `Auditoria` en Prisma; toda escritura debe registrar `usuario, entidad, accion, anterior, nuevo`. |
| Datos sensibles | El router de IA procesa local lo sensible y seudonimiza antes de enviar a la nube. **Ley 1581 de 2012.** |

**Pendiente (no implementado todavía):** hashing de contraseñas (argon2), rate limiting,
CSRF en mutaciones, guard de rol por ruta, y cifrado en reposo del almacenamiento de
documentos.

---

## 6. El router de IA

Definido en `entregable/docs/IA_Ampliada_Local_y_Google_Gratis.md` y parametrizado en
`/dashboard/configuracion`. Responsabilidades:

| Función | Entrada | Salida |
|---|---|---|
| OCR | PDF/foto escaneada | texto |
| Clasificación | texto + imagen | tipo de documento + confianza |
| Validación de checklist | documentos clasificados vs. checklist del perfil | faltantes, vencidos, ilegibles |
| Extracción (NLP) | informe y cuentas de cobro | actividades, fechas, valores, % ejecución |
| Redacción | datos del contrato + ejecución | borrador de acta |
| Detección de anomalías | informes y cobros | inconsistencias y duplicados |

**Regla de diseño:** el orquestador devuelve siempre `{ sugerencia, confianza, evidencia }`.
Si `confianza < umbral` (configurable, 85 % por defecto) el ítem pasa a revisión manual.
Ninguna decisión se toma automáticamente.

---

## 7. Decisiones técnicas y por qué

| Decisión | Motivo |
|---|---|
| Next.js App Router (no Fastify separado) | Un solo deploy, un solo lenguaje, menos infraestructura y menos mantenimiento. Las Route Handlers cubren la API del MVP. |
| Tailwind v4 CSS-first, sin `tailwind.config.ts` | Es el estándar de 3 de los 4 proyectos EGAN; los `.ts` existentes en `egan-docs` son muertos y generan confusión. |
| Semilla en memoria + repositorio | Permite desarrollar y demostrar sin levantar BD, y cambiar la implementación sin tocar la UI. |
| Inter vía `next/font` | Consistente con `egan-tecman`, evita layout shift y funciona offline. |
| `sonner` para toasts | Una dependencia ligera y sin tokens; unifica lo que hoy está disperso en 4 implementaciones distintas. |
| Componentes propios vs. shadcn CLI | Se conserva el *estilo* shadcn (cva, `cn()`, `data-slot`) pero con los tokens EGAN; evita que el CLI sobrescriba la identidad. |
| Modo claro forzado | Los 4 proyectos definen tokens dark pero ninguno los usa. Mantenerlo desactivado evita pantallas a medias. |

---

## 8. Calidad

```bash
npm run lint        # ESLint (next/core-web-vitals + typescript)
npm run typecheck   # tsc --noEmit
npm run build       # build de producción
```

Checklist de UI antes de cada merge: `docs/design-system/EGAN_DESIGN_SYSTEM.md` §12.

---

## 9. Extensibilidad

- **Nueva pantalla:** crear `app/dashboard/<modulo>/page.tsx`, añadir el ítem en
  `lib/navigation.ts` con sus roles, y su función en `lib/data/repositorio.ts`.
- **Nuevo estado de dominio:** añadirlo al mapa correspondiente en
  `components/shared/status-badge.tsx`. Nunca pintar un badge a mano.
- **Nuevo formato:** agregar el helper en `lib/format.ts` y usarlo desde todas las pantallas.
- **Multi-entidad:** ya existe el mecanismo `--brand-primary` (sección *Configuración*),
  el mismo que usan `egan-semacore` y `egan-docs` para el color por tenant.
