# TalentoOPS IA

Gestión del talento humano contratado por OPS a lo largo de todo el ciclo
**precontractual → contractual → poscontractual**: radicaciones con checklist,
expedientes digitales, contratos, informes, cuentas de cobro, seguridad social y
actas de supervisión.

> Proyecto para el Hospital de Tauramena (Casanare). **Los datos del seed son
> ficticios**; el repositorio no incluye documentos reales de personas.

## Tecnologías

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16.5 (App Router, Turbopack) |
| Interfaz | React 19, TypeScript 5, Tailwind CSS v4, Radix UI, lucide-react, sonner |
| Datos | Prisma 5 + MariaDB / MySQL 8+ |
| Validación | zod 4 |
| Estado y formularios | TanStack Query, react-hook-form |
| Contraseñas | Argon2id (`@node-rs/argon2`, binarios precompilados) |
| Documentos | ExcelJS (actas `.xlsx`), pdf-lib / unpdf |
| Sesión | Token HMAC en cookie httpOnly |
| Calidad | ESLint 9, `tsc --noEmit`, build de producción |

## Requisitos

- Node.js **20.9 o superior**
- MariaDB 11+ o MySQL 8+
- npm 10+

## Arranque local

1. Instala dependencias:

   ```bash
   npm ci
   ```

2. Crea `.env` a partir del ejemplo y completa los valores:

   ```bash
   cp .env.example .env
   ```

   | Variable | Qué poner |
   |---|---|
   | `DATABASE_URL` | Conexión a tu MariaDB, por ejemplo `mysql://root:@localhost:3306/talentops` |
   | `SESSION_SECRET` | Cadena aleatoria de **32 caracteres o más** |
   | `APP_URL` | URL con la que abrirás la app: `http://localhost:3000` o `http://192.168.1.10:3000` si entras por la red local |

3. Crea el esquema y carga los datos demo (el seed es idempotente):

   ```bash
   npm run db:push
   npm run db:seed
   ```

4. Arranca:

   ```bash
   npm run dev                    # desarrollo
   # o
   npm run build && npm start     # producción
   ```

Abre `http://localhost:3000` e inicia sesión con:

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@tauramena.gov.co` | `Tauramena.2026` | Administrador |
| `supervisor@tauramena.gov.co` | `Tauramena.2026` | Supervisor |
| `talentohumano@tauramena.gov.co` | `Tauramena.2026` | Talento humano |

## GitHub Codespaces

El repositorio trae `.devcontainer/`: al crear el Codespace se levanta Node 22 y
una MariaDB 11.4 conectada, y se prepara todo automáticamente.

1. En GitHub: **Code → Codespaces → Create codespace on main**.
2. Espera a que termine `postCreateCommand`. Ese paso crea `.env` con un
   `SESSION_SECRET` aleatorio y la URL HTTPS del Codespace, instala
   dependencias, sincroniza Prisma y carga los datos demo.
3. Arranca la app:

   ```bash
   npm run dev
   ```

4. Abre el puerto **3000**. Codespaces lo reenvía y muestra la URL
   `https://<codespace>-3000.app.github.dev`.

La base queda en `db:3306` (usuario `talentops`, clave `talentops`), solo dentro
de la red del Codespace.

Si necesitas repetir la preparación:

```bash
bash .devcontainer/post-create.sh
```

> El script escribe `APP_URL` con `https://` porque Codespaces sirve por HTTPS;
> de eso depende que la cookie de sesión `Secure` funcione.

> El código vive en GitHub, pero la base de datos y `storage/` viven dentro del
> Codespace. Si lo borras se pierden los datos y los archivos subidos: descarga
> un backup antes. Para `npm run build` conviene una máquina de 4 núcleos.

## Despliegue en un servidor

La app es un **servidor Node de larga duración** (no serverless): guarda los
originales en disco.

```bash
npm ci
npx prisma generate
npx prisma db push
npm run build
npm start                  # http://0.0.0.0:3000
# npm start -- -p 8080     # otro puerto
```

Checklist de producción:

- `DATABASE_URL`, `SESSION_SECRET` (≥ 32 caracteres) y `APP_URL` en el entorno.
- `storage/documentos` en un volumen **persistente** y con backup: ahí viven los
  archivos subidos (cédulas, planillas, contratos). No está en Git.
- Un solo proceso o almacenamiento compartido; Nginx/Caddy delante si hay dominio.
- Usa `https://` en `APP_URL` **solo** si hay TLS real. Si entras por IP sobre
  HTTP, déjalo en `http://IP:PUERTO` o el navegador rechazará la cookie.
- El `build` descarga la fuente Inter de Google Fonts: el servidor necesita
  salida a internet la primera vez.
- Para mantenerlo vivo, un servicio de systemd o pm2 (o un contenedor con
  volúmenes para `storage/` y MariaDB).

### Por qué no en Vercel

El sistema de archivos de las funciones serverless es efímero: los documentos
subidos se perderían. Para desplegar así habría que mover `storage/` a S3/MinIO
y ajustar `lib/documentos/almacen.ts`.

## Estructura

```
app/                  Pantallas (App Router) y API routes
components/           ui/ (primitivas), shared/ (compuestas), layout/ (shell)
lib/                  Datos, sesión, permisos, actas, documentos, IA
prisma/               schema.prisma y seed.ts
.devcontainer/        Node 22 + MariaDB para GitHub Codespaces
docs/                 Arquitectura, flujos, roadmap y sistema de diseño
entregable/           Documentación académica del proyecto
storage/              Originales subidos (ignorado por Git)
```

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000` |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build (requiere `npm run build`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` | Genera el cliente Prisma |
| `npm run db:push` | Sincroniza el esquema con la base |
| `npm run db:seed` | Carga catálogo y datos demo (idempotente) |

## Datos y seguridad

- **Nunca** subas `.env`, dumps, exports ni documentos reales: `.gitignore` ya
  excluye `storage/`, `.env*` y artefactos de build.
- Los originales se guardan fuera de `public/` y solo se sirven por una API con
  sesión (`/api/documentos/...`).
- Contraseñas con **Argon2id**; sesión firmada con HMAC en cookie httpOnly de 8 h.
- RBAC de 7 roles; el administrador puede previsualizar la app con otro rol
  (“Ver como”) sin escalar permisos reales.
- Ley 1581 de 2012: minimización de datos, control de acceso y seudonimización
  antes de enviar cualquier texto a un proveedor de IA en la nube.

## Limitaciones conocidas

- Los documentos demo del seed apuntan a archivos que no se versionan: al clonar,
  la descarga responde 404 con un mensaje explicativo hasta que subas originales
  o restaures un backup de `storage/`.
- `npm audit` reporta avisos transitivos de `exceljs` (`unzipper`, `glob`,
  `uuid`). El paquete solo se usa para **generar** `.xlsx`, no para leer archivos
  de terceros.
- En producción, Next.js enmascara los mensajes de error lanzados por Server
  Actions; en `npm run dev` se ven completos.

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md) | Capas, decisiones técnicas y paso de mock a base de datos |
| [`docs/FLUJOS.md`](docs/FLUJOS.md) | Flujo precontractual → poscontractual |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Fases y pendientes |
| [`docs/design-system/EGAN_DESIGN_SYSTEM.md`](docs/design-system/EGAN_DESIGN_SYSTEM.md) | Sistema de diseño EGAN |
| [`entregable/docs/Documentacion_Proyecto.md`](entregable/docs/Documentacion_Proyecto.md) | Documento maestro del proyecto |
