# EGAN Design System — Changelog

Formato: `## [x.y.z] — YYYY-MM-DD`.

## [1.0.0] — 2026-10-12

### Added
- Documento base `EGAN_DESIGN_SYSTEM.md`: principios, color, tipografía, espaciado,
  geometría, composición, componentes, estados, iconografía, motion, accesibilidad,
  convenciones de código y checklist de revisión.
- Diagnóstico comparativo de `egan-semacore`, `EGAN-RX`, `egan-docs` y `egan-tecman`
  con la matriz de divergencias y el plan de migración.
- Tokens canónicos: primario `#2563EB`, neutros slate, semánticos emerald/amber/red,
  `--radius: 0.75rem`, gráficos `chart-1..5`.

### Changed
- Primario unificado: `#3b66f5` (semacore) y `#3561f1` (docs) → `#2563EB`.
- Tipografía unificada: Inter vía `next/font` para todos los proyectos.
- Shell unificado: sidebar + header **blanco** (se retiran las barras de color a
  todo el ancho de semacore y egan-docs).
- Toast unificado en `sonner`.

### Deprecated
- `tailwind.config.*` (Tailwind v3) — los proyectos deben usar Tailwind v4 CSS-first.
- Emojis como iconos funcionales (`egan-docs`).
- Clases arbitrarias de color `[#hex]` — usar tokens.
