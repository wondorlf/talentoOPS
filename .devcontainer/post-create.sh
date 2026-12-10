#!/usr/bin/env bash
#
# Preparación automática de GitHub Codespaces.
#
# Se ejecuta una sola vez al crear el Codespace (postCreateCommand):
#   1. crea `.env` con un SESSION_SECRET aleatorio y la URL pública del Codespace
#   2. instala dependencias, genera el cliente Prisma
#   3. crea el esquema y carga los datos demo
#
# Si algo falla, se puede volver a ejecutar a mano:
#   bash .devcontainer/post-create.sh

set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "==> Creando .env"
  SECRETO="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))")"
  if [ -n "${CODESPACE_NAME:-}" ] && [ -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]; then
    URL_APP="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}"
  else
    URL_APP="http://localhost:3000"
  fi
  cat > .env <<EOF
# Generado por .devcontainer/post-create.sh
DATABASE_URL="${DATABASE_URL:-mysql://talentops:talentops@db:3306/talentops}"
SESSION_SECRET="${SECRETO}"
APP_URL="${URL_APP}"
IA_ROUTER="HIBRIDO"
IA_UMBRAL_CONFIANZA="85"
EOF
else
  echo "==> .env ya existe, se conserva"
fi

URL_APP="$(grep -E '^APP_URL=' .env | cut -d= -f2- | tr -d '"' || true)"

echo "==> Instalando dependencias"
npm ci

echo "==> Generando cliente Prisma"
npx prisma generate

echo "==> Sincronizando el esquema"
npx prisma db push --skip-generate

echo "==> Cargando datos demo"
npm run db:seed

echo
echo "Listo. Arranca la app con: npm run dev"
echo "URL del Codespace: ${URL_APP:-http://localhost:3000}"
