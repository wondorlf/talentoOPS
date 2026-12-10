#!/usr/bin/env bash
#
# Arranca la app cada vez que se inicia el Codespace (postStartCommand).
# Compila en modo produccion (o reutiliza el build) y deja el servidor
# desacoplado de la sesion, con el registro en .devcontainer/logs/app.log
#
#   tail -f .devcontainer/logs/app.log    # ver la salida
#   bash .devcontainer/start.sh           # arrancar a mano

set -uo pipefail

cd "$(dirname "$0")/.."

responde() {
  curl -fsS -o /dev/null --max-time 3 http://127.0.0.1:3000/login 2>/dev/null
}

if responde; then
  echo "==> La app ya responde en el puerto 3000"
  exit 0
fi

mkdir -p .devcontainer/logs

if [ ! -f .next/BUILD_ID ]; then
  echo "==> Compilando en modo produccion"
  if ! npm run build > .devcontainer/logs/build.log 2>&1; then
    echo "==> El build fallo; se arranca en modo desarrollo" >&2
    tail -5 .devcontainer/logs/build.log >&2
  fi
fi

pkill -f "next-server|next dev" 2>/dev/null
sleep 1

# setsid + nohup: el servidor sobrevive al cierre de la sesion que lo arranca.
if [ -f .next/BUILD_ID ]; then
  echo "==> Arrancando en produccion (npm start)"
  setsid nohup npm start > .devcontainer/logs/app.log 2>&1 < /dev/null &
else
  echo "==> Arrancando en desarrollo (npm run dev)"
  setsid nohup npm run dev > .devcontainer/logs/app.log 2>&1 < /dev/null &
fi

for _ in $(seq 1 40); do
  if responde; then
    echo "==> Listo: la app responde en el puerto 3000"
    exit 0
  fi
  sleep 3
done

echo "==> La app no respondio en 120 s. Revisa .devcontainer/logs/app.log" >&2
exit 1
