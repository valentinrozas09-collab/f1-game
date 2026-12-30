#!/bin/sh
# Corre todas las pruebas, de a cuatro a la vez: gestión, copia de la partida, controles, muro, manejo y los 24 circuitos.
cd "$(dirname "$0")" || exit 1
{
  echo gestion.test.mjs; echo partida.test.mjs; echo controles.test.mjs
  for c in monaco interlagos; do echo "muro.test.mjs $c"; done
  for c in interlagos suzuka; do echo "manejo.test.mjs $c"; done
  for c in $(node -e "import('../js/data.js').then(d => console.log(d.CIRCUITOS.map(c => c.id).join(' ')))"); do echo "sim.test.mjs $c"; done
} | xargs -P "${EN_PARALELO:-4}" -I{} sh -c 'o=$(node $1 2>&1) && { echo "$o" | tail -n 1 | sed "s|^|$1: |"; } || { echo "FALLA $1"; echo "$o"; exit 1; }' _ {}
