# EGAN Design System — Changelog

Formato: `## [x.y.z] — YYYY-MM-DD`.

## [1.1.0] — 2026-10-12

### Added
- **§14 Seguridad: los 20 controles, por nivel de riesgo.** La infraestructura real
  de EGAN (PM2 sobre IP, sin proxy inverso y sin TLS) hace que aplicar los 20 a
  ciegas **rompa producción**, así que se publican tierados:
  - **Nivel A — obligatorio siempre:** ocultar API keys, eliminar secretos de Git,
    BD no expuesta al cliente, hashear contraseñas, parametrizar queries, validar
    inputs y escanear dependencias.
  - **Nivel B — sólo con TLS/dominio/proxy:** anti-bots, forzar autenticación,
    bloquear manipulación de campos, cookies `secure`, rate limiting, sanitizar
    contenido, restringir archivos, datos mínimos en respuesta, security headers
    y forzar HTTPS.
  - **Nivel C — rediseño, no parche:** Row-Level Security, cifrado de datos
    sensibles y restringir acceso a registros.
- **§14.4 Argon2id obligatorio** (parámetros OWASP: m=19456 KiB, t=2, p=1;
  paquete `@node-rs/argon2` con binarios precompilados). Prohibido bcrypt en
  código nuevo; queda relegado a legado.
- **§14.5 Patrón de cookie seguro compatible con acceso por IP:** el flag `secure`
  se deriva de `APP_URL`, nunca de `NODE_ENV`.
- **§14.6 Evidencia** del diagnóstico sobre las 12 apps Next.js del parque EGAN.
- **§14.7 Checklist por app** antes de ponerla en producción.
- `lib/seguridad/password.ts` en talentoOPS: `hashearContrasena`,
  `verificarContrasena`, `esArgon2` y `necesitaRehash` (rehash transparente).

### Notes
- Diagnóstico que motivó el tiering: PM2 sin proxy (nada en 80/443), acceso por
  IP (`192.168.1.196:1991`, `190.14.232.222:1207`), Tailscale activo, sólo
  `egan-soporte` con dominio, cero apps con cabeceras de seguridad, ningún
  `.env` rastreado en Git, y verificación de contraseña real **solo en `egan-docs`**.
- Hallazgos abiertos: `mikrotik` con llaves de VPN en el historial de Git; las
  contraseñas de los seeds están hardcodeadas y repetidas entre proyectos.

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
