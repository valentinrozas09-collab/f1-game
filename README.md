# Gran Premio 2026

Juego de Fórmula 1 en 3D para el navegador, en español. Funciona en PC (teclado o joystick) y en celular (pantalla táctil).

- **11 equipos y 22 pilotos** titulares de la temporada 2026.
- **24 circuitos** con trazado real, en el orden del calendario original 2026 (de Melbourne a Yas Marina).
- Carrera rápida, clasificación y campeonato de 5, 12 o 24 fechas (se guarda en el navegador).
- **Modo carrera:** se dirige una escudería (una de las 11 o una propia) durante varias temporadas de 24 fechas. En cada una se elige manejar uno de los dos autos, dirigir desde el muro o ir directo al resultado.
- Boxes y neumáticos, lluvia, impulso de energía, daños y sanciones.

## Cómo jugarlo

No necesita instalación, pero sí un servidor web (no abre con doble clic en `index.html`):

```bash
npm start
```

Después, abrir http://localhost:8080. También se puede subir la carpeta tal cual a cualquier hosting estático.

| Acción | Teclado | Mando |
|---|---|---|
| Doblar, acelerar, frenar | Flechas o WASD | Palanca, RT, LT |
| Impulso | Espacio | A |
| Volver atrás | Z o Retroceso | B |
| Bajar y subir marcha (cambios manuales) | Q, E | LB, RB |
| Pedir boxes / elegir goma | B / 1 a 5 | X |
| Cámara, reponer, sonido, pausa | C, R, M, Esc | Y, Select, –, Start |

En el celular se dobla deslizando el pulgar, con botones o inclinando el teléfono.

**Controles** (en el menú y en la pausa) tiene sensibilidad, suavidad, fuerza de frenos, zona muerta, cambios manuales, vibración, movimiento de cámara y cambio de teclas, con una barra para probarlos. Todo queda guardado en el navegador.

**Ayudas de manejo:** freno, dirección, acelerador, tracción con ABS y trazada, cada una en tres niveles (nada, poca, mucha). La trazada cambia de color según tu velocidad: roja donde hay que frenar.

**Señales del límite:** las gomas chirrían, el mando vibra, la cámara se mueve y la barra de Agarre se vacía antes de que el auto se vaya. **Volver atrás** hace retroceder la carrera hasta 10 segundos; no está en el modo carrera.

## Modo carrera

Cada temporada tiene 24 fechas, una por circuito. El jugador decide:

- **Auto:** proyectos de aerodinámica, chasis, unidad de potencia y fiabilidad, para este año o para el próximo, con aviso si no terminan antes del cierre. Más ingenieros terminan antes y mejor, con rendimiento decreciente. Cada cuatro o cinco años cambia el reglamento.
- **Fábrica:** seis instalaciones, dotación y cinco jefaturas.
- **Pilotos y patrocinadores:** ofertas, renovaciones, indemnizaciones y bonos por objetivos. En calidad alta, las marcas que firmás van pintadas en tu auto.
- **Finanzas:** estado de resultados, flujo de fondos, balance, presupuesto contra real, préstamos y bienes de uso con amortización lineal. Hay un tope presupuestario con sanciones.
- **Directorio:** pide un puesto que sale del último resultado (dos tercios) y de la fuerza del auto (un tercio), sin aflojar más de un puesto por año (dos si cambia el reglamento). A mitad de temporada revisa: si vas por debajo, pide una cantidad de puntos en seis fechas.
- **Confianza (0 a 100):** cuesta más subirla cerca de 100, y cada año nuevo vuelve en parte hacia 55. Con 75 o más al cierre, el directorio aporta capital (salvo que sobre caja); debajo de 45 no aprueba obras; debajo de 35, tampoco rediseños; con menos de 25 al cierre, te despide. La gestión también termina por quiebra (tres fechas seguidas en descubierto).
- **Muro de boxes:** ritmo, gomas y paradas de los dos autos en vivo, con velocidad hasta 16×, o salto directo al resultado.

- **Manejar:** el auto elegido lo conduce el usuario (también la clasificación, si quiere) y el compañero corre en automático. El nivel de los rivales va de 0 a 100 y se ajusta después de cada carrera manejada, comparando el puesto obtenido con el que le corresponde al auto.
- **Circuitos a favor y en contra:** cada circuito pide curvas rápidas, curvas lentas o rectas, y cada auto tiene un carácter que cambia por temporada y se compensa en el año. Lo desarrollado en cada área también cuenta. Se ve en Auto, en el calendario y antes de cada carrera.
- **Fines de semana cambiantes:** la puesta a punto varía por equipo y por fecha, los rivales a veces se despistan (más con lluvia) y hay más roturas. En temporadas simuladas, los cuatro primeros suman entre el 87 y el 89 % de los puntos.
- **Primeros pasos:** en la primera temporada, una lista corta de tareas en Resumen. Se puede cerrar.

La partida se guarda en el navegador después de cada decisión. Desde **Copia de la partida** se descarga en un archivo o se copia como código, y se carga en otro dispositivo. Al cargar se controla que esté completa y que el balance cierre; la partida que estaba en curso queda guardada como anterior.

Las partidas de versiones anteriores (15 fechas) terminan su temporada con el calendario viejo y pasan a 24 en la siguiente. Sueldos, premios, patrocinios y amortización anual no cambian; los bonos por carrera se reparten entre las 24.

## Qué es real y qué es estimado

- **Real:** trazado y longitud de los circuitos, equipos, pilotos, números y puntaje. También la planta y ubicación de edificios, calles, bosques, lagos y trampas de leca (OpenStreetMap / Overture), y el relieve de todos los circuitos menos Mónaco y Singapur (medición satelital, suavizada).
- **Estimado:** el rendimiento de cada auto (`motor` y `carga` en `js/data.js`) se definió a partir del orden final del campeonato de constructores 2026; no son datos técnicos. También el relieve de Mónaco y Singapur (el satélite mide techos, no calles), la probabilidad de lluvia de cada fecha, la línea de largada y el lado de los boxes (deducidos de los edificios del mapa; en Madrid y Yeda no se pudieron confirmar), el ancho de pista, los muros, los boxes, las tribunas agregadas, el aspecto de las fachadas (materiales con fotos, con un estilo elegido para cada ciudad: no son los frentes reales) y la altura de los edificios que el mapa no informa.
- **Autos:** la batalla (3,40 m), el ancho (1,90 m), las gomas más angostas, las llantas de 18 pulgadas, el alerón trasero de tres elementos y la falta de alerón inferior siguen el reglamento 2026. Los colores, el dibujo y la ubicación de los nombres siguen fotos de la temporada 2026 en Mercedes, Ferrari, McLaren, Alpine, Aston Martin, Audi, Cadillac, Haas, Williams y Red Bull; en Racing Bulls, las descripciones publicadas en su presentación. **Es aproximado** el dibujo exacto de cada decoración y la carrocería: todas parten de la misma forma y cambian, a ojo, la trompa, los pontones, la toma de aire y la aleta. Los patrocinadores de los equipos reales son los de 2026, escritos en letra común, sin copiar sus logos ni su tipografía, y no están todos. En el modo carrera, tu auto lleva las marcas ficticias que firmás.
- **Valores de juego:** en el modo carrera, todos los importes, sueldos, contratos, niveles de pilotos, instalaciones y personal son inventados o estimados para equilibrar la partida. No son datos reales de los equipos. También lo que pide cada circuito y el carácter de cada auto. Los patrocinadores, las jefaturas y los pilotos sin equipo son ficticios.
- **Ubicación aproximada:** la vuelta al mundo de Suzuka, el puente del viejo óvalo de Monza, los barcos de Mónaco y los edificios característicos agregados en Singapur, Bakú, Baréin, Montreal, Spielberg, Yas Marina y Shanghái. Interlagos no tiene leca cargada en el mapa y por eso no aparece.

## Física

El auto del jugador usa un modelo de dos ejes con deriva de neumáticos, transferencia de peso, agarre compartido entre doblar y frenar, carga aerodinámica, alerones activos, pendiente, combustible, temperatura y desgaste de gomas, aire sucio y superficies distintas (asfalto, piano, pasto, leca) por cada lado. Los rivales siguen la trazada ideal con los mismos límites de agarre, potencia, pendiente y desgaste, y a veces se equivocan.

## Archivos

- `js/data.js`: equipos, pilotos, circuitos y neumáticos. Es el archivo para ajustar valores.
- `js/track.js`: geometría de la pista, superficies y trazada ideal.
- `js/sim.js`: física, rivales, boxes, clima y reglas.
- `js/gestion.js`: modelo del modo carrera (economía, desarrollo, mercado y temporadas), sin pantalla. `js/oficina.js`: sus pantallas. `js/muro.js`: órdenes durante la carrera. `js/partida.js`: copia de la partida.
- `js/controles.js`: teclado, mando, pantalla táctil y sus ajustes.
- `js/car3d.js`, `js/world3d.js`, `js/efectos.js`, `js/texturas.js`: gráficos. `texturas/`: fotos de materiales, que se bajan solo en calidad alta; `tools/texturas.py` las prepara; `tools/arboles.py` y `tools/ramas.cjs` arman la hoja de ramas y cortezas, y `tools/fachadas.py`, la de ventanas y vidrios. `js/libreas.js`: los colores y el dibujo de cada equipo, y los de la escudería propia. La fibra de carbono, las gomas, los nombres de los patrocinadores, las llantas, el público, los muros y el interior de los boxes se dibujan por código. En calidad baja, o si las fotos no se pueden bajar, los árboles y las fachadas también. El diseño de los cascos es inventado. `js/borde.js`: árboles, pasto, público y banderas junto a la pista. `js/optimo.js`: dibuja lo mismo con menos trabajo (en calidad alta, los árboles a más de unos 95 m son una imagen precalculada del mismo árbol; se descarta lo que la cámara no ve y se agrupan las piezas fijas). `js/main.js`: menús, controles y pantalla.
- `mapas/*.json`: entorno de cada circuito. `js/relieve-data.js`: alturas de la pista.
- `tools/build-circuits.mjs` genera `js/circuits-data.js`. Los mapas salen de `tools/descargar-overture.py`, `tools/descargar-relieve.py` y `tools/build-mapas.py`, en ese orden.

`npm test` corre, de a cuatro pruebas a la vez, carreras completas automáticas en los 24 circuitos, partidas de varias temporadas del modo carrera (verifica que el balance cierre después de cada decisión) las órdenes del muro, una fecha manejada por un piloto automático de prueba y la copia de la partida (ida y vuelta, partidas viejas y archivos dañados). Tarda unos dos minutos.

## Créditos

Trazados: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), © 2019-2025 Tomislav Bacinger, licencia MIT. 

Edificios, calles, vegetación y agua (`mapas/`): © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) y [Overture Maps Foundation](https://overturemaps.org), versión 2026-12-16.0. Esos archivos derivados se distribuyen bajo la [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/).

Relieve: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) de Mapzen/Tilezen, a partir de SRTM, GMTED2010, NED y otras [fuentes públicas](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

Fotos de materiales (`texturas/`): [Poly Haven](https://polyhaven.com), licencia [CC0](https://polyhaven.com/license). Asphalt Pit Lane (Dimitrios Savva), Leafy Grass (Charlotte Baglioni), Gravel Floor (Jenelle van Heerden y Matterfield), Coast Sand 01 (Rob Tuytel), Concrete Wall 007 (Dario Barresi, Rico Cilliers y Charlotte Baglioni), Painted Plaster Wall, Clay Roof Tiles 02 y Box Profile Metal Sheet (Amal Kumar), Withered Grass y Concrete Pavement 02 (Charlotte Baglioni), White Sandstone Blocks 02 (Rob Tuytel), Brick Wall 006 (Jan Burghardt). Los árboles salen de los modelos Tree Small 02 (Rico Cilliers), Island Tree 02 y Fir Sapling Medium (Rob Tuytel y Rico Cilliers) y de las cortezas Bark Brown 02 (Rob Tuytel), Pine Bark (Dimitrios Savva) y Palm Tree Bark (Dimitrios Savva y Rico Cilliers). Las ventanas y los vidrios son materiales *Facade* de [ambientCG](https://ambientcg.com), también [CC0](https://docs.ambientcg.com/license/). Están adaptadas para el juego.

Los autos se dibujaron mirando fotos de [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:2026_Formula_One_season_cars); esas fotos no están incluidas en el juego.

Motor gráfico: [three.js](https://threejs.org), licencia MIT.

Proyecto de aficionados, no oficial, sin relación con Formula 1, la FIA ni los equipos. Los nombres de equipos y patrocinadores son marcas de sus dueños y aparecen solo como referencia, para uso personal: antes de distribuir el juego o ganar dinero con él, hacen falta sus permisos.
