#!/bin/sh
# Corre los cinco circuitos en paralelo.
cd "$(dirname "$0")" || exit 1
f=0; p=""
for c in suzuka monaco monza interlagos vegas; do node sim.test.mjs $c & p="$p $!"; done
for i in $p; do wait $i || f=1; done
exit $f
