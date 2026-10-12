# EGAN Design System — v1.1

> **Documento base de referencia para todos los proyectos EGAN.**
> Fuente canónica de verdad sobre colores, tipografía, espaciado, composición, componentes y estados.
> Si un proyecto contradice este documento, **este documento tiene la razón**.

**Aplica a:** `talentoOPS` (referencia/implementación canónica) · `egan-semacore` · `EGAN-RX` · `egan-docs` · `egan-tecman` (EganDesk) · futuros proyectos.
**Última actualización:** 12/10/2026.
**Stack estándar:** Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS **v4** (CSS-first) · shadcn/ui sobre Radix · `lucide-react` · `sonner`.

---

## 0. Resumen ejecutivo (la síntesis en 1 minuto)

| Dimensión | Decisión EGAN |
|---|---|
| **Color primario** | **`#2563EB`** (azul royal). Un solo acento saturado en toda la interfaz. |
| **Neutros** | Escala **slate** (de `#F8FAFC` a `#020617`). Nunca gray/zinc/neutral puro. |
| **Superficies** | Página `#F8FAFC` · tarjeta `#FFFFFF` · sutil `#F1F5F9` · borde `#E2E8F0`. |
| **Semánticos** | éxito emerald · advertencia amber · peligro red · información = primario. |
| **Tipografía** | **Inter** (via `next/font`), cuerpo **14 px**, micro-etiquetas **10–11 px en MAYÚSCULAS**. |
| **Radio** | token `--radius: 0.75rem` → control **8 px**, tarjeta **12 px**, modal **16 px**. |
| **Elevación** | Plana: `shadow-sm` en tarjetas, `shadow-xl`/`2xl` solo en modales. |
| **Shell** | Sidebar izquierdo **240–256 px** + header **56–64 px** + `main` con scroll propio. |
| **Estado** | **Modo claro forzado** (tokens dark existentes pero desactivados). |
| **Iconografía** | **`lucide-react` exclusivamente**. Nunca emoji como icono de UI. |
| **Idioma** | Interfaz en **español** (Colombia). |

---

## 1. Principios de diseño

1. **Un solo acento.** El azul `#2563EB` identifica *acción y foco*. Todo lo demás es neutro. Si hay dos colores saturados compitiendo, hay un error de diseño.
2. **El color comunica significado, no decoración.** Verde = vigente/aprobado. Ámbar = por vencer/en revisión. Rojo = vencido/rechazado. Azul = información/en curso. Gris = sin dato/inactivo.
3. **Densidad alta, legibilidad intacta.** Los usuarios son personal administrativo que repite tareas 8 h/día: tablas densas, pero con contraste ≥ 4.5:1 y área táctil ≥ 40 px en acciones.
4. **MAYÚSCULAS solo en etiquetas cortas.** Frases completas jamás en mayúsculas (reduce la velocidad de lectura ~10 %).
5. **Consistencia por encima de novedad.** Un componente nuevo debe justificarse; reutilizar siempre que sea posible.
6. **Estados primero.** Toda pantalla que consume datos define *cargando*, *vacío*, *error* y *éxito* antes de diseñar el caso feliz.
7. **Human-in-the-loop.** En flujos con IA: la IA **sugiere**, el humano **decide**. Nunca automatizar una decisión sin trazabilidad.

---

## 2. Color

### 2.1 Tokens de marca

| Token | Hex | Uso |
|---|---|---|
| `--egan-primary` | **`#2563EB`** | Botones primarios, links, nav activo, foco, header de marca. |
| `--egan-primary-hover` | **`#1D4ED8`** | Hover de primarios. |
| `--egan-primary-active` | **`#1E40AF`** | Pressed. |
| `--egan-primary-soft` | **`#DBEAFE`** | Fondos suaves, badges de info, item de nav activo. |
| `--egan-primary-tint` | **`rgba(37,99,235,0.10)`** | Hover de fila, tab activo, chips. |
| `--egan-ring` | **`#3B82F6`** | Anillo de foco (ring-2 + /20 de opacidad). |
| `--egan-ink` | **`#0F172A`** | Texto de máxima jerarquía sobre claro (slate-900). |

> **Nota histórica:** `#3b66f5` (egan-semacore) y `#3561f1` (egan-docs) son variantes del mismo azul royal. Se **unifican a `#2563EB`** por ser el valor Tailwind `blue-600`, ya usado nativamente en `EGAN-RX` y `egan-tecman`. Beneficio: cero clases arbitrarias, compatibilidad total con utilidades `blue-*`.

### 2.2 Neutros — escala slate

| Token | Hex | Rol |
|---|---|---|
| `slate-50` | `#F8FAFC` | Fondo de página. |
| `slate-100` | `#F1F5F9` | Fondo sutil, thead, hover, cajas de icono. |
| `slate-200` | `#E2E8F0` | **Color de borde por defecto.** |
| `slate-300` | `#CBD5E1` | Borde de input, iconos inactivos, fila punteada. |
| `slate-400` | `#94A3B8` | Texto terciario y **micro-etiquetas**. |
| `slate-500` | `#64748B` | Texto apagado, placeholders, encabezados de tabla. |
| `slate-600` | `#475569` | **Cuerpo de texto.** |
| `slate-700` | `#334155` | Texto fuerte, labels de formulario. |
| `slate-800` | `#1E293B` | Encabezados, sidebar texto fuerte, footer oscuro. |
| `slate-900` | `#0F172A` | Títulos de página, texto inverse sobre claro. |
| `slate-950` | `#020617` | Superficie más profunda (visores, modales oscuros). |

### 2.3 Semánticos

| Rol | 50 | 100 | 500 | 600 | 700 | Uso |
|---|---|---|---|---|---|---|
| **Éxito** emerald | `#ECFDF5` | `#D1FAE5` | `#10B981` | `#059669` | `#047857` | Vigente, aprobado, completado. |
| **Advertencia** amber | `#FFFBEB` | `#FEF3C7` | `#F59E0B` | `#D97706` | `#B45309` | Por vencer, en revisión, pendiente. |
| **Peligro** red | `#FEF2F2` | `#FEE2E2` | `#EF4444` | `#DC2626` | `#B91C1C` | Vencido, rechazado, error, faltante. |
| **Información** blue | `#EFF6FF` | `#DBEAFE` | `#3B82F6` | `#2563EB` | `#1D4ED8` | En curso, informativo (= primario). |
| **Secundario** slate | `#F8FAFC` | `#F1F5F9` | `#64748B` | `#475569` | `#334155` | Neutro / inactivo / sin dato. |

**Acentos opcionales (uso restringido — ver §2.5):**

| Token | Hex | Uso permitido |
|---|---|---|
| violet | `#8B5CF6` | Categorías/metadata (p. ej. modalidad de contrato). |
| orange | `#F97316` | Nivel de alerta intermedio (semáforo) / acceso restringido. |
| sky | `#0EA5E9` | Series de gráficos. |

### 2.4 Semáforo de dominio (obligatorio en módulos de vencimientos/documentos)

Un **punto de 10 px** + etiqueta, jamás solo color:

| Estado | Dot | Texto | Fondo |
|---|---|---|---|
| Vigente / OK | `bg-emerald-500` | `text-emerald-700` | `bg-emerald-50` |
| Por vencer (≤ 30 d) | `bg-amber-400` | `text-amber-700` | `bg-amber-50` |
| Alerta | `bg-orange-500` | `text-orange-700` | `bg-orange-50` |
| Vencido / crítico | `bg-red-500` | `text-red-700` | `bg-red-50` |
| Sin vencimiento | `bg-slate-300` | `text-slate-500` | `bg-slate-100` |

### 2.5 Regla de los 3 colores

> En cualquier pantalla, como máximo **tres** colores saturados simultáneamente:
> **primario (azul)** + **uno semántico del estado vigente** + **(opcional) uno de alerta**.
> Los demás acentos (violet/orange/sky) solo en badges de categoría o series de gráficos, nunca en CTA.

### 2.6 Tokens CSS (copiar y pegar en `app/globals.css`)

```css
@import "tailwindcss";
@import "tw-animate-css";

@theme inline {
  /* Marca */
  --color-primary:        #2563EB;
  --color-primary-hover:  #1D4ED8;
  --color-primary-soft:   #DBEAFE;
  --color-ring:           #3B82F6;
  --color-ink:            #0F172A;

  /* Superficies (alias semánticos shadcn) */
  --color-background:     #F8FAFC;
  --color-foreground:     #0F172A;
  --color-card:           #FFFFFF;
  --color-card-foreground:#0F172A;
  --color-muted:          #F1F5F9;
  --color-muted-foreground:#64748B;
  --color-border:         #E2E8F0;
  --color-input:          #CBD5E1;
  --color-subtle:         #F1F5F9;

  /* Semánticos de dominio */
  --color-success:        #059669;
  --color-success-soft:   #D1FAE5;
  --color-warning:        #D97706;
  --color-warning-soft:   #FEF3C7;
  --color-danger:         #DC2626;
  --color-danger-soft:    #FEE2E2;

  /* Gráficos */
  --color-chart-1: #2563EB;
  --color-chart-2: #10B981;
  --color-chart-3: #F59E0B;
  --color-chart-4: #8B5CF6;
  --color-chart-5: #0EA5E9;

  --radius: 0.75rem;
}

:root {
  --brand-primary: #2563EB;   /* sobrescribible en runtime por tenant */
}
```

---

## 3. Tipografía

### 3.1 Familia

```tsx
// app/layout.tsx
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
```
`<body className={`${inter.variable} font-sans antialiased`}>`

- **Fallback:** `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Monoespaciada** solo para: números de documento, códigos de radicado, URLs, hashes → `font-mono font-medium tracking-tight`.
- **Prohibido:** emoji como icono funcional; se usan `lucide-react`.

### 3.2 Escala (base `1rem = 16px`, cuerpo = **14 px**)

| Rol | Clase | Peso | Color | Notas |
|---|---|---|---|---|
| **Eyebrow / breadcrumb** | `text-[10px]` | `font-bold` | `text-slate-400` | `uppercase tracking-[0.2em]` |
| **Micro-etiqueta** (★ firma EGAN) | `text-[11px]` | `font-bold` | `text-slate-400` o `text-slate-500` | `uppercase tracking-wider` |
| **Label de formulario** | `text-xs` | `font-semibold` | `text-slate-700` | sentence case (no mayúsculas en labels largos) |
| **Cuerpo** | `text-sm` (14 px) | `font-normal` | `text-slate-600` | línea base de toda la app |
| **Cuerpo fuerte** | `text-sm` | `font-semibold` | `text-slate-800` | énfasis en tabla/lista |
| **Encabezado de tabla** | `text-[11px]` | `font-semibold` | `text-slate-500` | `uppercase tracking-wide` |
| **Título de tarjeta** | `text-sm` | `font-semibold` | `text-slate-800` | opcional `uppercase tracking-wide` si es kicker |
| **Título de página** | `text-lg sm:text-xl` | `font-bold` | `text-slate-900` | `tracking-tight`, sentence case |
| **Título de sección (h2)** | `text-base sm:text-lg` | `font-semibold` | `text-slate-900` | |
| **Dato / KPI** | `text-2xl sm:text-3xl` | `font-bold` | `text-slate-900` | `tabular-nums tracking-tight` |
| **Display** (solo landing/login) | `text-4xl sm:text-5xl` | `font-black` | `text-slate-900` | `tracking-tight` |

**★ Firma tipográfica EGAN:** la micro-etiqueta `text-[11px] font-bold uppercase tracking-wider text-slate-400` precede a casi toda información (columnas, KPIs, secciones, estados). Aparece en **todos** los proyectos y es lo que hace que una pantalla "se vea EGAN".

### 3.3 Jerarquía de una página (patrón obligatorio)

```
[eyebrow: text-[10px] uppercase tracking-[0.2em] text-slate-400]   ← contexto/sección
[Título: text-lg sm:text-xl font-bold text-slate-900]              ← qué es
[subtítulo: text-xs sm:text-sm text-slate-500]                      ← para qué / período
─────────────────────────────────────────────────────────────────
[KPI cards o filtros]
[contenido principal: tarjeta/tabla]
```

Implementado en `components/shared/page-header.tsx` → **usar siempre**, no reimplementar.

### 3.4 Longitud de línea y densidad

- Texto corrido: `max-w-[70ch]`.
- Tablas: densas (`px-4 py-3`), `text-sm`; en tablas de más de 10 columnas bajar a `text-[13px]`.
- Números siempre alineados a la derecha con `tabular-nums`.

---

## 4. Espaciado, retícula y geometría

### 4.1 Escala de espaciado
Escala Tailwind estándar (`4px` base): `1 · 2 · 3 · 4 · 6 · 8 · 12 · 16` (`0.25 → 4rem`).

**Ritmo fijo:**

| Contexto | Valor |
|---|---|
| Padding de `main` | `p-6` (móvil) / `md:p-8` (escritorio) |
| Padding de tarjeta | `p-6` (estándar) · `p-4` (tarjeta compacta) |
| Separación entre secciones | `space-y-6` |
| Separación dentro de una tarjeta | `space-y-4` |
| Separación de campos de formulario | `space-y-1.5` entre label/input, `space-y-4` entre campos |
| Gap de grid de tarjetas/KPIs | `gap-4` |
| Gap de grid denso (logos, chips) | `gap-2` / `gap-3` |
| Encabezado de página → contenido | `mb-6` |
| Gap de botones de acción | `gap-3` |

### 4.2 Retícula responsive

| Bloque | Móvil | Tablet | Escritorio |
|---|---|---|---|
| KPI / stats | `grid-cols-1` | `grid-cols-2` | `grid-cols-2 lg:grid-cols-4` |
| Contenido editorial | `grid-cols-1` | `grid-cols-2` | `grid-cols-2 xl:grid-cols-3` |
| Filtros de tabla | `grid-cols-1` | `grid-cols-2` | `grid-cols-2 md:grid-cols-4` |
| Sidebar | off-canvas (drawer) | oculta | `w-60`/`w-64` fija |

### 4.3 Anchos de contenido

| Caso | Clase |
|---|---|
| Listas y tablas (default) | `w-full` sin `max-w` |
| Formularios | `max-w-3xl mx-auto` |
| Ajustes / configuración | `max-w-6xl mx-auto` |
| Lectura / detalle | `max-w-5xl mx-auto` |
| Modal default | `max-w-lg` · grande `max-w-2xl` · masivo `max-w-5xl` |
| Login / portal público | `max-w-md` (tarjeta) sobre panel de color |

### 4.4 Radio (`--radius: 0.75rem`)

| Elemento | Clase | px |
|---|---|---|
| Controles (input, botón, select, checkbox) | `rounded-lg` | 8 |
| Tarjetas, paneles, ítems de nav | `rounded-xl` | 12 |
| Modales, KPI cards | `rounded-2xl` | 16 |
| Badges, pills, avatares, puntos | `rounded-full` | — |
| Tablas (contenedor) | `rounded-xl` | 12 |

### 4.5 Bordes y elevación

| Elemento | Estilo |
|---|---|
| Borde por defecto | `border border-slate-200` |
| Divisor de fila en tabla | `divide-y divide-slate-100` |
| Separador de sección | `border-t border-slate-200` |
| Tarjeta | `shadow-sm` (**única elevación permitida en contenido**) |
| Header fijo | `border-b border-slate-200 bg-white` (+ `shadow-sm` solo si se superpone) |
| Modal | `shadow-xl` + overlay `bg-slate-900/50 backdrop-blur-sm` |
| Dropdown/tooltip | `shadow-lg` |
| Botón primario | `shadow-sm` (opcional `shadow-blue-600/20` para énfasis) |

**Prohibido** en contenido: `shadow-md`, `shadow-lg`, `shadow-2xl`, gradientes y sombras de color en tarjetas. Reservados a modales, overlays y landing.

---

## 5. Composición y layout

### 5.1 Shell de aplicación (patrón único)

```tsx
<div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
  <Sidebar />                       {/* w-60 lg:w-64, fija, bg-white border-r border-slate-200 */}
  <div className="flex min-w-0 flex-1 flex-col">
    <Header />                      {/* h-14 lg:h-16, bg-white border-b border-slate-200 */}
    <main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
  </div>
</div>
```

> **Regla:** `main` es el **único** contenedor con scroll. El shell nunca hace scroll horizontal.

### 5.2 Sidebar (240–256 px)

```
┌──────────────────────────────┐
│ [logo] EGAN · TALENTOOPS     │  p-4, border-b border-slate-200
│        micro versión         │  text-[10px] uppercase text-slate-400
├──────────────────────────────┤
│ SECCIÓN (text-[10px] uppercase text-slate-400 tracking-widest)
│  ○ Panel                     │
│  ○ Contratistas              │  item: flex items-center gap-3 px-3 py-2.5 rounded-lg
│  ● Contratos          ◦ 3    │  texto: text-sm font-medium text-slate-600
│     └ activo                 │  activo: bg-blue-50 text-blue-700 font-semibold
│                              │           + icono text-blue-600 + indicador bg-blue-600
├──────────────────────────────┤
│ [avatar] Nombre · Rol        │  p-4 border-t
└──────────────────────────────┘
```

- Icono `w-4 h-4` / `w-5 h-5` (`lucide-react`), color `text-slate-400` → activo `text-blue-600`.
- Badge de contador a la derecha: `ml-auto rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white`.
- Colapsable a `w-[68px]` (solo icono) con tooltips.
- Móvil: drawer off-canvas con overlay `bg-black/50 backdrop-blur-sm`.

### 5.3 Header (56–64 px)

```
┌────────────────────────────────────────────────────────────────────┐
│ [☰ móvil]  SECCIÓN / Página          🔍 buscar   🔔(3)   [avatar] │
└────────────────────────────────────────────────────────────────────┘
```
`h-14 lg:h-16 shrink-0 border-b border-slate-200 bg-white px-4 lg:px-6 flex items-center gap-4`

- **No** llevar el título de página: ese va en el `PageHeader` dentro de `main` (evita duplicación).
- El header es **blanco**. Las barras de color a todo el ancho (`#3561f1`, `#3b66f5`) se **retiran** por romper la regla de un solo acento y encarecer el contraste.

### 5.4 Anatomía de una pantalla

```
┌─ main ────────────────────────────────────────────────────────────┐
│ PageHeader (eyebrow + título + subtítulo + acciones a la derecha) │
│                                                                   │
│ [KPI card] [KPI card] [KPI card] [KPI card]   ← opcional          │
│                                                                   │
│ Card ─┬─ CardHeader (título + filtros/acción)                     │
│       └─ CardContent (tabla / form / gráfico)                     │
│                                                                   │
│ Card de alertas / actividad reciente                              │
└───────────────────────────────────────────────────────────────────┘
```

### 5.5 Patrón de tabla (el más usado)

```tsx
<div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead className="bg-slate-50">
        <tr className="border-b border-slate-200">
          <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Nombre</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        <tr className="transition-colors hover:bg-slate-50">
          <td className="px-4 py-3 text-slate-700">…</td>
        </tr>
      </tbody>
    </table>
  </div>
  <Pagination />   {/* pie de tabla, border-t border-slate-100 */}
</div>
```

- `th`: `px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500`
- `td`: `px-4 py-3 text-sm text-slate-600` (celdas fuertes `text-slate-800 font-medium`)
- Números/dinero: `text-right tabular-nums`
- Columna de identidad: `font-medium text-slate-800` + sub-línea `text-xs text-slate-400`
- Acciones: alineadas a la derecha, `opacity-0 group-hover:opacity-100` **solo** si hay > 5 acciones; si son 1–2 siempre visibles.
- Mínimo ancho `min-w-[800px]` + `overflow-x-auto` en pantallas con muchas columnas.

### 5.6 Patrón de tarjeta

```tsx
<section className="rounded-xl border border-slate-200 bg-white shadow-sm">
  <header className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sección</p>
      <h2 className="text-sm font-semibold text-slate-800">Título</h2>
    </div>
    <Button variant="outline" size="sm">Acción</Button>
  </header>
  <div className="p-6">…</div>
</section>
```

### 5.7 KPI card

```tsx
<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Contratos activos</p>
  <div className="mt-2 flex items-end justify-between">
    <span className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">128</span>
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
      <TrendingUp className="h-3 w-3" /> +12%
    </span>
  </div>
  <p className="mt-2 text-xs text-slate-400">vs. mes anterior</p>
</div>
```
**Prohibido:** fondos degradados de color y emojis en KPIs (presentes en `egan-docs`).

---

## 6. Componentes

Los componentes viven en `components/ui/` y son **la única fuente** de cada patrón.
Convención shadcn: `cva` para variantes, `cn()` (`clsx` + `tailwind-merge`) para composición.

### 6.1 Botones

| Variante | Estilo | Uso |
|---|---|---|
| `default` | `bg-blue-600 text-white hover:bg-blue-700 shadow-sm` | Una por pantalla/form. CTA primario. |
| `secondary` | `bg-white border border-slate-200 text-slate-700 hover:bg-slate-50` | Acción secundaria. |
| `soft` | `bg-blue-50 text-blue-700 hover:bg-blue-100` | Acción destacada no dominante. |
| `ghost` | `text-slate-600 hover:bg-slate-100` | Acciones de fila, cancelar. |
| `destructive` | `bg-red-600 text-white hover:bg-red-700` | Eliminar, rechazar (siempre con confirmación). |
| `outline-ghost` | `border border-slate-200 text-slate-500 hover:text-slate-700` | Acciones terciarias. |

**Tamaños:** `sm` `h-8 px-3 text-[13px]` · `default` `h-10 px-4 text-sm` · `lg` `h-11 px-6 text-sm` · `icon` `h-9 w-9`.

**Regla de texto en botones:**
- CTA principal / acciones de formulario → **sentence case**: `font-semibold text-sm`.
- Micro-acciones dentro de tablas y chips → **MAYÚSCULAS**: `text-[11px] font-bold uppercase tracking-wider`.

**Regla de disposición:** acciones alineadas a la derecha, `gap-3`, orden `[secundaria] [primaria]`. El primario siempre a la derecha en español (dirección de lectura).

**Carga:** `disabled` + `Loader2 className="h-4 w-4 animate-spin"` + texto cambiando a `-ndo…` (`Guardando…`, `Generando…`).

### 6.2 Badges / pills de estado

```tsx
// forma única: 10% de tinte + texto 700
<span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5
                 text-[11px] font-bold uppercase tracking-wide
                 bg-emerald-100 text-emerald-700">Aprobado</span>
```

| Estado | Clase |
|---|---|
| success | `bg-emerald-100 text-emerald-700` |
| warning | `bg-amber-100 text-amber-700` |
| danger | `bg-red-100 text-red-700` |
| info | `bg-blue-100 text-blue-700` |
| neutral | `bg-slate-100 text-slate-600` |
| violet | `bg-violet-100 text-violet-700` |
| orange | `bg-orange-100 text-orange-700` |

Variantes sólidas (`bg-blue-600 text-white`) **solo** para contadores/filtros seleccionados, nunca para estados.

### 6.3 Campos de formulario

```tsx
<Label htmlFor="x">Tipo de personal</Label>          // text-xs font-semibold text-slate-700
<Input id="x" placeholder="Selecciona…" />           // ver spec abajo
<FormHint>Texto de ayuda.</FormHint>                 // text-xs text-slate-400
<FieldError>Este campo es obligatorio.</FieldError>  // text-xs font-medium text-red-600
```

**Input spec:**
`h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400`

- Label **siempre visible arriba**; placeholder nunca sustituye al label.
- Select/combobox con icono `ChevronDown` a la derecha, `pr-9`.
- Errores inline + `aria-invalid` + `aria-describedby`; nunca solo de color (icono + texto).
- Checkbox: `h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/20`.

### 6.4 Modal / Dialog

```
overlay: fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm
content: w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl
header:  flex items-start justify-between gap-4 mb-4
título:  text-base font-semibold text-slate-900
sub:     text-xs text-slate-500
cuerpo:  max-h-[70vh] overflow-y-auto space-y-4
footer:  mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4
```
- Cierre con `X` (`lucide`) arriba a la derecha **y** con `Esc` **y** clic en overlay.
- Una sola acción primaria por modal.
- Destruye foco al cerrar (Radix lo hace).

### 6.5 Toast

**Librería: `sonner`.** Posición `top-right`, `richColors` desactivado (usar icono + texto neutro sobre blanco con barra de acento de 4 px).

| Tipo | Icono | Barra |
|---|---|---|
| success | `CheckCircle2` verde `#059669` | verde |
| error | `XCircle` rojo `#DC2626` | rojo |
| info | `Info` azul `#2563EB` | azul |

Mensajes en español, concreto y en pasado: `"Contrato ACT-2026-014 creado"`.

### 6.6 Empty state

```tsx
<div className="flex flex-col items-center justify-center px-6 py-16 text-center">
  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
    <Icon className="h-7 w-7 text-slate-400" />
  </div>
  <p className="mt-4 text-sm font-semibold text-slate-600">Sin contratistas todavía</p>
  <p className="mt-1 max-w-sm text-xs text-slate-400">Radica la primera carpeta para que la IA la clasifique.</p>
  <Button className="mt-5">Radicar carpeta</Button>
</div>
```
**Siempre** incluye una acción primaria de salida. Nunca dejar al usuario en un cul-de-sac.

### 6.7 Estados de carga

| Nivel | Patrón |
|---|---|
| Página | `Skeleton` (`animate-pulse rounded-lg bg-slate-200`) replicando la forma real del layout. **Prohibido** el spinner a pantalla completa salvo boot. |
| Tabla | 5–8 filas skeleton con la misma altura (`h-12`). |
| Botón | `Loader2` + `animate-spin` + `disabled`. |
| Proceso largo (IA, PDF) | Card de progreso con `ProgressBar` + texto de etapa: `Clasificando documento 3 de 14…`. |
| Inline/parcial | `animate-pulse` sobre el fragmento. |

**Timeout:** toda petición con loading debe tener abort/timeout ≥ 15 s y degradar a estado de error reintentable.

### 6.8 Estados de error

```tsx
<div className="rounded-xl border border-red-200 bg-red-50 p-4">
  <div className="flex gap-3">
    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
    <div>
      <p className="text-sm font-semibold text-red-800">No se pudo cargar el expediente</p>
      <p className="mt-1 text-xs text-red-700">Verifica tu conexión e inténtalo de nuevo.</p>
      <Button variant="outline" size="sm" className="mt-3">Reintentar</Button>
    </div>
  </div>
</div>
```
Toda pantalla define: `loading · empty · error · success`. Nunca renderizar `undefined`.

---

## 7. Iconografía y gráficos

- **Librería única:** `lucide-react`. Tamaños: `h-4 w-4` (inline) · `h-5 w-5` (nav/acciones) · `h-7 w-7` (empty states) · `size={20}` en tarjetas.
- **Prohibido:** emoji como icono funcional (⚠️ ✅ 🔍 📑) — presente en `egan-docs`, a corregir.
- **Prohibido:** SVG inline hecho a mano salvo logos y diagramas.
- Iconos siempre acompañados de `aria-label` o texto visible.
- **Gráficos:** `recharts`, paleta `--color-chart-1..5` (azul, verde, ámbar, violeta, cielo), grid `stroke-slate-200`, texto `text-[11px] text-slate-400`, sin borde de eje. Sin leyendas si hay ≤ 3 series (labels directos).

---

## 8. Movimiento (motion)

Mínimo y funcional. `tw-animate-css` provee `animate-in fade-in …`.

| Contexto | Animación |
|---|---|
| Aparición de sección | `animate-in fade-in slide-in-from-bottom-2 duration-300` |
| Modal | `duration-200 zoom-in-95` + overlay `fade-in` |
| Toast | `slide-in-from-right-2 fade-in duration-300` |
| Hover de fila/botón | `transition-colors duration-150` |
| Press | `active:scale-[0.98]` |
| Progreso/estado | `animate-pulse` (skeleton), `animate-spin` (loader) |

**Prohibido:** parallax, animaciones > 500 ms, animaciones en bucle que roben atención, `motion`/`framer-motion` salvo orquestación de lista.

---

## 9. Accesibilidad (obligatorio)

- Contraste: texto cuerpo ≥ **4.5:1**, texto grande/iconos ≥ **3:1**.
- Foco **siempre visible**: `focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2`.
- Área táctil mínima **40 × 40 px** en acciones.
- Iconos decorativos → `aria-hidden="true"`; iconos de acción → `aria-label`.
- Modales con `aria-labelledby` / `aria-describedby`.
- Estados **nunca solo por color**: icono + texto + color (semáforo §2.4).
- Tablas semánticas (`<th scope="col">`), formularios con `<label htmlFor>`.
- `lang="es"` en `<html>`.
- Movimiento reducido: respetar `prefers-reduced-motion`.
- Fechas en formato `dd/MM/aaaa`, moneda `$ 1.234.567` (es-CO) vía `Intl.DateTimeFormat` / `Intl.NumberFormat`.

---

## 10. Convenciones de código

| Tema | Regla |
|---|---|
| Idioma | UI y comentarios en **español**; nombres de archivo/API en inglés. |
| CSS | Tailwind **v4 CSS-first**. **Sin** `tailwind.config.*` (los existentes en `egan-docs` son muertos). |
| Componentes | `components/ui/*` = primitivas genéricas · `components/shared/*` = compuestas de app · `components/layout/*` = shell. |
| Nombre de archivos | `kebab-case.tsx` para componentes (`status-badge.tsx`), `PascalCase.tsx` solo si se hereda de shadcn. |
| Clases | `cn()` para combinar. **Evitar clases arbitrarias** (`[#2563EB]`) — usar tokens. |
| Estilos en línea | Solo para valores dinámicos de datos (color de tenant, ancho de progreso). |
| Datos | Acceso detrás de un repositorio (`lib/data/*`) para poder cambiar de mock a Prisma sin tocar la UI. |
| Formularios | `react-hook-form` + `zod` desde el inicio. |
| Consultas | `@tanstack/react-query` para estado servidor (evita `useEffect` + `fetch` manuales). |
| Peticiones | `AbortController` + timeout + manejo de error tipado. |
| Fechas/moneda | **Nunca** `toLocaleString()` suelto; helpers centralizados `lib/format.ts`. |
| Auditoría | Toda acción de escritura registra `usuario_id`, `entidad`, `accion`, `previo/nuevo`. |

### 10.1 Anti-patrones prohibidos

- ❌ Barra de header a todo el ancho en color saturado.
- ❌ Más de un acento saturado compitiendo en la misma pantalla.
- ❌ Emojis como iconos.
- ❌ `text-[8px]` / `text-[9px]` (ilegibles; mínimo `text-[10px]`).
- ❌ `font-black` + `uppercase` en títulos de página largos.
- ❌ KPI con degradado de fondo o emoji.
- ❌ Pantalla sin estados `loading/empty/error`.
- ❌ Colores de estado en `style={{}}` en lugar de tokens.
- ❌ Componentes propios cuando ya existe uno en `components/ui`.
- ❌ Decisión tomada automáticamente por IA sin revisión humana.

---

## 11. Diagnóstico de los proyectos existentes

| Dimensión | egan-semacore | EGAN-RX | egan-docs | egan-tecman | **Decisión unificada** |
|---|---|---|---|---|---|
| Next.js | 15.4.9 | 15.5.18 | 16.1.1 | 14 (frontend) | **15.x** (App Router) |
| Tailwind | **v4** | **v4** | v4 + config v3 muerto | 3.3.6 | **v4 CSS-first** |
| shadcn | sí (new-york) | sí (base-nova, muerto) | no (Argon propio) | sí + Radix | **sí, `neutral` + `cssVariables`** |
| Fuente | sistema | sistema | Open Sans (import comentado) | **Inter** | **Inter vía `next/font`** |
| Primario | `#3b66f5` | `#2563eb` + indigo `#4f46e5` | `#3561f1` + navy `#172b4d` | **`#2563eb`** | **`#2563EB`** |
| Neutros | slate | slate | gris Argon `#8898aa`/`#32325d` | slate | **slate** |
| Radio base | 10 px | 8 px | 8 px | 12 px | **`--radius: 0.75rem`** |
| Base de texto | 14 px | 14 px | 14 px | 14 px | **14 px** |
| Micro-etiqueta | 10 px black | 10–11 px bold | 10 px bold | 10 px bold | **11 px bold uppercase** |
| Shell | sidebar 256 + header de color | top-nav | sidebar 256 + header `#3561f1` h-28 | sidebar 240 + header blanco | **sidebar + header blanco h-14/16** |
| Iconos | lucide | lucide + svg manual | **emoji + heroicons inline** | lucide | **lucide** |
| Toast | propio | sonner | react-hot-toast | Radix | **sonner** |
| Dark mode | tokens sin activar | no existe | no existe | tokens forzados a light | **light forzado (tokens presentes)** |

### 11.1 Plan de migración (cuando se decida alinear)

1. **egan-tecman** — ya cumple casi todo. Migrar Tailwind v3 → v4 y homologar variantes de botón. Riesgo medio (1035 `rounded-xl`).
2. **EGAN-RX** — añadir tokens en `globals.css`, eliminar `indigo`, adoptar shell con sidebar. Riesgo bajo (app pequeña).
3. **egan-semacore** — reemplazar `#3b66f5` → `#2563EB` (ya hay override en runtime, es un cambio de un default) y retirar el header de color saturado. Riesgo bajo.
4. **egan-docs** — el más divergente: paleta Argon → slate/blue, emoji → lucide, borrar `tailwind.config.ts` muerto, `animate-*` muertos → `tw-animate-css`, header `#3561f1` → blanco. Riesgo alto, requiere QA visual.

---

## 12. Checklist de revisión de UI (antes de merge)

- [ ] ¿Un solo acento saturado (`#2563EB`)? ¿Los demás colores comunican estado?
- [ ] ¿Título de página con `PageHeader` (eyebrow + título + subtítulo)?
- [ ] ¿`loading` / `empty` / `error` / `success` implementados?
- [ ] ¿Empty state con acción de salida?
- [ ] ¿Todos los iconos de `lucide-react` (sin emoji)?
- [ ] ¿Micro-etiquetas `text-[11px] font-bold uppercase tracking-wider`?
- [ ] ¿Radio 8/12/16 px según §4.4? ¿Solo `shadow-sm` en tarjetas?
- [ ] ¿Tabla con `th` en mayúsculas y `divide-y divide-slate-100`?
- [ ] ¿Foco visible, contraste ≥ 4.5:1, targets ≥ 40 px?
- [ ] ¿Fechas `dd/MM/aaaa` y moneda `$ 1.234.567`?
- [ ] ¿Responsive en 360 / 768 / 1280 px sin scroll horizontal?
- [ ] ¿Acciones de escritura con confirmación y auditoría?
- [ ] ¿La IA solo sugiere y hay revisión humana trazable?

---

## 13. Referencias de implementación

| Recurso | Ruta en `talentoOPS` |
|---|---|
| Tokens CSS | `app/globals.css` |
| Fuentes y shell raíz | `app/layout.tsx` |
| Primitivas UI | `components/ui/` |
| Compuestas | `components/shared/` |
| Shell de app | `components/layout/` |
| Navegación por rol | `lib/navigation.ts` |
| Helpers de formato | `lib/format.ts` |
| Números de versión de este documento | `docs/design-system/CHANGELOG.md` |

---

## 14. Seguridad (20 controles, por nivel de riesgo)

Los 20 controles son **obligatorios**, pero no todos se pueden activar hoy. La
infraestructura real de EGAN es **PM2 + `next start` sobre IP, sin proxy
inverso y sin TLS** (§14.2), así que aplicarlos a ciegas **rompe producción**.

Se publican por eso en tres niveles. El nivel define **cuándo** se aplica, no
si es opcional: los tres son la meta.

### 14.1 Nivel A — obligatorio siempre (sin dependencia de infraestructura)

Se aplican desde el primer commit de cualquier app nueva. No rompen nada.

| # | Control | Regla concreta en el stack EGAN |
|---|---|---|
| 1 | Ocultar API keys | Ningún secreto en el código. Todo en `.env.local` (gitignored) o en las variables de PM2. **Nunca** en cliente ni en el repo. |
| 2 | Eliminar secretos de Git | `.gitignore` con `.env` / `.env.*` y `!.env.example`. Commit de ejemplo sólo con placeholders. Rotación obligatoria si algo se cuela. |
| 4 | BD no expuesta al cliente | El cliente **nunca** habla con la base de datos. Acceso sólo desde servidor (Route Handlers / Server Components / Prisma). Sin credenciales en `NEXT_PUBLIC_*`. |
| 11 | Hashear contraseñas | **Argon2id** — ver §14.4. **Prohibido bcrypt en código nuevo.** |
| 13 | Parametrizar queries | Prisma/ORM por defecto. Si hay SQL crudo, usar `$queryRawUnsafe` **nunca** con interpolación de entrada del usuario. |
| 14 | Validar inputs | `zod` en toda escritura que llegue del cliente. Rechazar por tipo y por rango; **no** confiar en el `type` del input HTML. |
| 20 | Escanear dependencias | `npm audit` en la revisión. Parche **selectivo**, nunca `npm audit fix --force` (sube majors y rompe el build). |

### 14.2 Nivel B — sólo con TLS, dominio y proxy delante

| # | Control | Por qué no puede aplicarse hoy | Requisito previo |
|---|---|---|---|
| 3 | Protección contra bots | reCAPTCHA necesita internet y dominio. En intranet por IP **fallaría y bloquearía el login**. | Dominio + salida a internet, o usar honeypot (sin captcha). |
| 7 | Forzar autenticación | Un middleware global **tapa las páginas públicas** (login, reset, formularios). | Lista explícita de rutas públicas por app. |
| 9 | Bloquear manipulación de campos | Validación estricta rechaza envíos legítimos (campos de más, enums viejos ya en uso). | Desplegar primero en **modo reportar**, pasar a rechazar después. |
| 10 | Proteger cookies (`secure`) | `Secure` con HTTP real hace que el navegador **rechace la cookie y el login deje de funcionar**. | Derivar el flag de `APP_URL`, nunca de `NODE_ENV` (§14.5). |
| 12 | Rate limiting | Sin proxy, **todos los usuarios comparten la IP**. El límite por IP bloquea a todos a la vez. | Proxy inverso con IP real por usuario, o límite por sesión. |
| 15 | Sanitizar contenido | Puede borrar formato legítimo del texto enriquecido que el personal ya usa. | Migrar plantillas existentes y revisar casos reales. |
| 16 | Restringir archivos subidos | Apretar tipos/tamaños **rechaza PDFs escaneados grandes** que sí son válidos. | Muestreo real de documentos del hospital antes de fijar límites. |
| 17 | Devolver sólo datos autorizados | Si la API deja de enviar campos que el front lee, **rompe en runtime, no en build**. | Inventario de qué consume cada pantalla. |
| 18 | Security headers | **HSTS atasca el dominio a HTTPS y no se recupera al revertir**. CSP rompe scripts inline y CDN. | Dominio con TLS y una ronda de pruebas de CSP en `Report-Only`. |
| 19 | Forzar HTTPS | **No existe certificado para una IP.** Rompería el 100% del acceso actual. | Certificado o túnel con dominio. |

### 14.3 Nivel C — rediseño, no parche

| # | Control | Por qué | Qué exige |
|---|---|---|---|
| 5 | Row-Level Security | Ninguna app tiene modelo de ámbito/tenant. Un filtro mal condicionado = **los usuarios no ven nada**. | Agregar columna de ámbito, decidir el default y reindexar. |
| 6 | Encriptar datos sensibles | Cifrar columnas existentes **rompe índices y todo `WHERE`/`ORDER BY`** sobre ellas. | Plan de migración por fases + reindexado + descifrado en la capa de acceso. |
| 8 | Restringir acceso a registros | Puede cortar flujos donde un rol lee registros que "no debería" pero necesita para operar. | Mapeo funcional previo con los usuarios. |

### 14.4 Hasheo de contraseñas: Argon2id

**Parámetros obligatorios (OWASP Password Storage Cheat Sheet):**

| Parámetro | Valor |
|---|---|
| Variante | **Argon2id** |
| `memoryCost` (m) | **19456** KiB (19 MiB) |
| `timeCost` (t) | **2** |
| `parallelism` (p) | **1** |

- Paquete: **`@node-rs/argon2`** — binarios precompilados (incluye `win32-x64-msvc`),
  sin node-gyp ni compilación en el servidor.
- **bcrypt queda prohibido en código nuevo.** OWASP lo relega a sistemas legados
  donde Argon2 no está disponible. Ya existe implementación en `lib/seguridad/password.ts`
  (talentoOPS), con `necesitaRehash()` para migrar transparente en el login.
- **Rechazar también:** SHA-256/512 solo, MD5, `crypto.createHash`, contraseñas en claro,
  y cualquier hasheo casero.
- El salt lo genera la librería y viaja dentro del hash. No gestionarlo a mano.

**Migración de apps con bcrypt:** no se puede comparar un hash bcrypt con Argon2.
Se migra **re-hasheando en el login**: se verifica con el algoritmo viejo, y si
coincide se guarda el hash Argon2 nuevo. El usuario no nota nada. Si no se puede
hacer así, reseteo de contraseña.

### 14.5 Patrón de cookie seguro (compatible con acceso por IP)

> **El acceso por IP sobre HTTP es un requisito de EGAN**, no un descuido: muchas
> apps se usan sólo en la red local, sin dominio. El patrón debe permitir ambas
> cosas.

```ts
// Derivar SIEMPRE de la URL pública, nunca de NODE_ENV.
export const HAY_HTTPS =
  process.env.NODE_ENV === "production" &&
  (process.env.APP_URL ?? "").startsWith("https://");

store.set(COOKIE, valor, { httpOnly: true, sameSite: "lax", secure: HAY_HTTPS, path: "/" });
```

`secure: NODE_ENV === "production"` **es incorrecto**: con `npm run build && npm start`
sobre IP y HTTP, el navegador descarta la cookie y el login no funciona. Lo tenían
`egan-soporte` y `talentoOPS`; corregido en `lib/sesion.ts`.

### 14.6 Evidencia: por qué el tiering y no una regla absoluta

Diagnóstico hecho sobre el parque real de EGAN (12 apps Next.js, 2026-10):

| Hecho | Detalle |
|---|---|
| Runtime | PM2 (`ecosystem.config`) + `next start` |
| Proxy inverso | **No hay** — nada escuchando en 80/443 |
| TLS | **No hay** |
| Acceso | IP directa con puerto: `192.168.1.196:1991`, `190.14.232.222:1207`, `localhost:1025` |
| Red | **Tailscale** activo (red privada) |
| Excepción | Solo `egan-soporte` vía `https://egan.kozow.com:2026` (túnel con dominio) |
| Cabeceras de seguridad | **Ninguna app las tiene** |
| Secretos en Git | **Ningún `.env` rastreado** (bien). Excepción: `mikrotik` con llaves de VPN en el historial. |
| Verificación de contraseña real | **Solo `egan-docs`**. El resto sólo hashea en seeds. |

Si los 20 controles se publicaran como innegociables absolutos y alguien los
aplicara, caería producción en varias apps.

### 14.7 Checklist por app (antes de ponerla en producción)

**Siempre (Nivel A):**
- [ ] Sin secretos en el código ni en el repo; `.env.example` con placeholders.
- [ ] Sin credenciales de BD en `NEXT_PUBLIC_*`.
- [ ] Contraseñas con Argon2id (19 MiB, t=2, p=1).
- [ ] Sin SQL crudo con interpolación de entrada.
- [ ] `zod` validando toda escritura del cliente.
- [ ] `npm audit` revisado; parche selectivo.

**Sólo si hay TLS/dominio/proxy (Nivel B):**
- [ ] `secure` de la cookie derivado de `APP_URL`.
- [ ] HSTS y CSP probados primero en `Report-Only`.
- [ ] Rate limiting por sesión o por IP real del proxy.
- [ ] Páginas públicas declaradas en el middleware.
- [ ] Validación en modo reportar antes de pasar a rechazar.
- [ ] Límites de archivo fijados con documentos reales.

**Antes de tocar datos existentes (Nivel C):**
- [ ] RLS: modelo de ámbito definido y default probado.
- [ ] Cifrado: plan de migración, reindexado y lectura en la capa de acceso.
- [ ] Acceso a registros: mapeo funcional hecho con los usuarios.
