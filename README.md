# Gran Premio 2026

Juego de Fórmula 1 en 3D para el navegador, en español. Funciona en PC (teclado o joystick) y en celular (pantalla táctil).

- **11 equipos y 22 pilotos** titulares de la temporada 2026.
- **5 circuitos** con trazado real: Suzuka, Mónaco, Monza, Interlagos y Las Vegas.
- Carrera rápida, clasificación y campeonato (se guarda en el navegador).
- **Modo carrera:** se dirige una escudería (una de las 11 o una propia) durante varias temporadas.
- Boxes y neumáticos, lluvia, impulso de energía, daños y sanciones.

## Cómo jugarlo

No necesita instalación, pero sí un servidor web (no abre con doble clic en `index.html`):

```bash
npm start
```

Después, abrir http://localhost:8080. También se puede subir la carpeta tal cual a cualquier hosting estático.

| Acción | Teclas |
|---|---|
| Doblar, acelerar, frenar | Flechas o WASD |
| Impulso | Espacio |
| Pedir boxes / elegir goma | B / 1 a 5 |
| Cámara, volver a la pista, sonido, pausa | C, R, M, Esc |

En **Carrera** se eligen las ayudas (freno, dirección, acelerador, tracción y ABS, trazada) y la calidad gráfica.

## Modo carrera

Cada temporada tiene 15 fechas (cada circuito, tres veces). Las carreras las corren los pilotos; el jugador decide:

- **Auto:** proyectos de aerodinámica, chasis, unidad de potencia y fiabilidad, para este año o para el próximo. Cada cuatro o cinco años cambia el reglamento.
- **Fábrica:** seis instalaciones, dotación y cinco jefaturas.
- **Pilotos y patrocinadores:** ofertas, renovaciones, indemnizaciones y bonos por objetivos.
- **Finanzas:** estado de resultados, flujo de fondos, balance, presupuesto contra real, préstamos y bienes de uso con amortización lineal. Hay un tope presupuestario con sanciones.
- **Directorio:** fija objetivos. La gestión termina por despido (confianza menor a 25 al cierre del año) o por quiebra (tres fechas seguidas en descubierto).
- **Muro de boxes:** ritmo, gomas y paradas de los dos autos en vivo, con velocidad hasta 16×, o salto directo al resultado.

La partida se guarda en el navegador después de cada decisión.

## Qué es real y qué es estimado

- **Real:** trazado y longitud de los circuitos, equipos, pilotos, números y puntaje. También la planta y ubicación de edificios, calles, bosques, lagos y trampas de leca (OpenStreetMap / Overture), y el relieve de Suzuka, Monza, Interlagos y Las Vegas (medición satelital, suavizada).
- **Estimado:** el rendimiento de cada auto (`motor` y `carga` en `js/data.js`) se definió a partir del orden final del campeonato de constructores 2026; no son datos técnicos. También el relieve de Mónaco (el satélite mide techos, no calles), el ancho de pista, los muros, los boxes, las tribunas agregadas, el aspecto de las fachadas y la altura de los edificios que el mapa no informa.
- **Valores de juego:** en el modo carrera, todos los importes, sueldos, contratos, niveles de pilotos, instalaciones y personal son inventados o estimados para equilibrar la partida. No son datos reales de los equipos. Los patrocinadores, las jefaturas y los pilotos sin equipo son ficticios.
- **Ubicación aproximada:** la vuelta al mundo de Suzuka, el puente del viejo óvalo de Monza y los barcos de Mónaco. Interlagos no tiene leca cargada en el mapa y por eso no aparece.

## Física

El auto del jugador usa un modelo de dos ejes con deriva de neumáticos, transferencia de peso, agarre compartido entre doblar y frenar, carga aerodinámica, alerones activos, pendiente, combustible, temperatura y desgaste de gomas, aire sucio y superficies distintas (asfalto, piano, pasto, leca) por cada lado. Los rivales siguen la trazada ideal con los mismos límites de agarre, potencia, pendiente y desgaste, y a veces se equivocan.

## Archivos

- `js/data.js`: equipos, pilotos, circuitos y neumáticos. Es el archivo para ajustar valores.
- `js/track.js`: geometría de la pista, superficies y trazada ideal.
- `js/sim.js`: física, rivales, boxes, clima y reglas.
- `js/gestion.js`: modelo del modo carrera (economía, desarrollo, mercado y temporadas), sin pantalla. `js/oficina.js`: sus pantallas. `js/muro.js`: órdenes durante la carrera.
- `js/car3d.js`, `js/world3d.js`, `js/efectos.js`, `js/texturas.js`: gráficos. `js/borde.js`: árboles, pasto, público y banderas junto a la pista. `js/main.js`: menús, controles y pantalla.
- `mapas/*.json`: entorno de cada circuito. `js/relieve-data.js`: alturas de la pista.
- `tools/build-circuits.mjs` genera `js/circuits-data.js`. Los mapas salen de `tools/descargar-overture.py`, `tools/descargar-relieve.py` y `tools/build-mapas.py`, en ese orden.

`npm test` corre carreras completas automáticas en los cinco circuitos, partidas de varias temporadas del modo carrera (verifica que el balance cierre después de cada decisión) y las órdenes del muro.

## Créditos

Trazados: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), © 2019-2025 Tomislav Bacinger, licencia MIT. 

Edificios, calles, vegetación y agua (`mapas/`): © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) y [Overture Maps Foundation](https://overturemaps.org), versión 2026-12-16.0. Esos archivos derivados se distribuyen bajo la [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).

Relieve: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) de Mapzen/Tilezen, a partir de SRTM, GMTED2010, NED y otras [fuentes públicas](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Motor gráfico: [three.js](https://threejs.org), licencia MIT.

Proyecto de aficionados, no oficial, sin relación con Formula 1, la FIA ni los equipos. Las marcas pertenecen a sus dueños.
