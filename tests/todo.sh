#!/bin/sh
# Corre en paralelo los cinco circuitos, la gestión y las órdenes del muro.
cd "$(dirname "$0")" || exit 1
f=0; p=""
for c in suzuka monaco monza interlagos vegas; do node sim.test.mjs $c & p="$p $!"; done
node gestion.test.mjs & p="$p $!"
for c in monaco interlagos; do node muro.test.mjs $c & p="$p $!"; done
for i in $p; do wait $i || f=1; done
exit $f
