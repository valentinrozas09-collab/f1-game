# Gran Premio 2026

Juego de Fórmula 1 en 3D para el navegador, en español. Funciona en PC (teclado o joystick) y en celular (pantalla táctil).

- **11 equipos y 22 pilotos** titulares de la temporada 2026.
- **5 circuitos** con trazado real: Suzuka, Mónaco, Monza, Interlagos y Las Vegas.
- Carrera rápida, clasificación y campeonato (se guarda en el navegador).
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

## Qué es real y qué es estimado

- **Real:** trazado y longitud de los circuitos, equipos, pilotos, números y puntaje.
- **Estimado:** el rendimiento de cada auto (`motor` y `carga` en `js/data.js`) se definió a partir del orden final del campeonato de constructores 2026; no son datos técnicos. El relieve, el ancho de pista, los boxes y la escenografía son aproximados.

## Archivos

- `js/data.js`: equipos, pilotos, circuitos y neumáticos. Es el archivo para ajustar valores.
- `js/track.js`: geometría de la pista y trazada ideal.
- `js/sim.js`: física, rivales, boxes, clima y reglas.
- `js/car3d.js`, `js/world3d.js`: gráficos. `js/main.js`: menús, controles y pantalla.
- `tools/build-circuits.mjs`: genera `js/circuits-data.js`.

`npm test` corre carreras completas automáticas en los cinco circuitos.

## Créditos

Trazados: [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), © 2019-2025 Tomislav Bacinger, licencia MIT. Motor gráfico: [three.js](https://threejs.org), licencia MIT.

Proyecto de aficionados, no oficial, sin relación con Formula 1, la FIA ni los equipos. Las marcas pertenecen a sus dueños.
