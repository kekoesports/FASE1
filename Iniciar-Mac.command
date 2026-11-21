#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Falta Node.js. Descárgalo de https://nodejs.org (versión LTS), instálalo y vuelve a abrir este archivo."
  open https://nodejs.org
  read -p "Pulsa Enter para cerrar"
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Instalando dependencias (solo la primera vez, unos minutos)..."
  npm install --no-audit --no-fund
fi
npm run demo
