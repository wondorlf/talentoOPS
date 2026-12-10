#!/usr/bin/env bash
#
# Arranca la app cada vez que se inicia el Codespace (postStartCommand).
# Deja el servidor en segundo plano y el registro en .devcontainer/logs/app.log
#
#   tail -f .devcontainer/logs/app.log    # ver la salida
#   bash .devcontainer/start.sh           # arrancar a mano

set -euo pipefail

cd "$(dirname "$0")/.."

if curl -fsS -o /dev/null --max-time 3 http://127.0.0.1:3000/login 2>/dev/null; then
  echo "==> La app ya responde en el puerto 3000"
  exit 0
fi

mkdir -p .devcontainer/logs

echo "==> Arrancando la app en segundo plano"
nohup npm run dev > .devcontainer/logs/app.log 2>&1 &
echo "    PID $!  ·  registro en .devcontainer/logs/app.log"

for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null --max-time 3 http://127.0.0.1:3000/login 2>/dev/null; then
    echo "==> Listo: la app responde en el puerto 3000"
    exit 0
  fi
  sleep 3
done

echo "==> La app no respondio en 180 s. Revisa .devcontainer/logs/app.log" >&2
exit 1
