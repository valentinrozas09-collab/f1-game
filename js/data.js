// Datos editables del juego: equipos, pilotos, circuitos, neumáticos.

// Equipos y pilotos titulares de la temporada 2026, en el orden final del campeonato de constructores.
// motor / carga: rendimiento relativo (1 = mejor). Son valores de juego estimados a partir de ese orden,
// no mediciones técnicas. nivel del piloto: ídem.
export const EQUIPOS = [
  { id: 'mercedes', nombre: 'Mercedes', color: '#00a19b', c1: '#aeb7bb', c2: '#101416', c3: '#00d7c6', motor: 1.000, carga: 1.000,
    pilotos: [{ n: 'Kimi Antonelli', a: 'ANT', num: 12, nivel: .999 }, { n: 'George Russell', a: 'RUS', num: 63, nivel: .996 }] },
  { id: 'ferrari', nombre: 'Ferrari', color: '#d40015', c1: '#dc0014', c2: '#f3f1ee', c3: '#ffe100', motor: .990, carga: .985,
    pilotos: [{ n: 'Charles Leclerc', a: 'LEC', num: 16, nivel: .997 }, { n: 'Lewis Hamilton', a: 'HAM', num: 44, nivel: .997 }] },
  { id: 'redbull', nombre: 'Red Bull', color: '#1b3a8c', c1: '#14275f', c2: '#d8102f', c3: '#ffc906', motor: .990, carga: .975,
    pilotos: [{ n: 'Max Verstappen', a: 'VER', num: 3, nivel: 1.004 }, { n: 'Isack Hadjar', a: 'HAD', num: 6, nivel: .993 }] },
  { id: 'mclaren', nombre: 'McLaren', color: '#e06a00', c1: '#ff8000', c2: '#17181a', c3: '#47c7fc', motor: .996, carga: .974,
    pilotos: [{ n: 'Lando Norris', a: 'NOR', num: 1, nivel: .999 }, { n: 'Oscar Piastri', a: 'PIA', num: 81, nivel: .995 }] },
  { id: 'rb', nombre: 'Racing Bulls', color: '#3f63d6', c1: '#f2f4f8', c2: '#2143b8', c3: '#e2182f', motor: .985, carga: .945,
    pilotos: [{ n: 'Liam Lawson', a: 'LAW', num: 30, nivel: .994 }, { n: 'Arvid Lindblad', a: 'LIN', num: 41, nivel: .991 }] },
  { id: 'alpine', nombre: 'Alpine', color: '#0878c9', c1: '#0a6fc2', c2: '#ff86c4', c3: '#ffffff', motor: .990, carga: .934,
    pilotos: [{ n: 'Pierre Gasly', a: 'GAS', num: 10, nivel: .996 }, { n: 'Franco Colapinto', a: 'COL', num: 43, nivel: .993 }] },
  { id: 'haas', nombre: 'Haas', color: '#b3202c', c1: '#eceded', c2: '#16171a', c3: '#e10a1f', motor: .980, carga: .928,
    pilotos: [{ n: 'Oliver Bearman', a: 'BEA', num: 87, nivel: .995 }, { n: 'Esteban Ocon', a: 'OCO', num: 31, nivel: .992 }] },
  { id: 'audi', nombre: 'Audi', color: '#8d1a10', c1: '#a9adb0', c2: '#17181a', c3: '#f50f00', motor: .968, carga: .930,
    pilotos: [{ n: 'Nico Hülkenberg', a: 'HUL', num: 27, nivel: .994 }, { n: 'Gabriel Bortoleto', a: 'BOR', num: 5, nivel: .993 }] },
  { id: 'williams', nombre: 'Williams', color: '#0a53d8', c1: '#0b49c4', c2: '#0a1a3d', c3: '#8fd3ff', motor: .988, carga: .908,
    pilotos: [{ n: 'Carlos Sainz', a: 'SAI', num: 55, nivel: .997 }, { n: 'Alexander Albon', a: 'ALB', num: 23, nivel: .994 }] },
  { id: 'aston', nombre: 'Aston Martin', color: '#00665a', c1: '#00594f', c2: '#0c1f1c', c3: '#cedc00', motor: .950, carga: .912,
    pilotos: [{ n: 'Fernando Alonso', a: 'ALO', num: 14, nivel: .999 }, { n: 'Lance Stroll', a: 'STR', num: 18, nivel: .988 }] },
  { id: 'cadillac', nombre: 'Cadillac', color: '#4c5058', c1: '#0f1013', c2: '#f0f0f0', c3: '#c9a45c', motor: .970, carga: .886,
    pilotos: [{ n: 'Sergio Pérez', a: 'PER', num: 11, nivel: .994 }, { n: 'Valtteri Bottas', a: 'BOT', num: 77, nivel: .994 }] },
];

// Cinco circuitos en el orden del calendario 2026.
// inicio: distancia (m) de la línea de meta sobre el trazado original. ancho: media calzada (m).
// alturas: [distancia original, metros]. Son aproximadas: la fuente del trazado no trae relieve.
// boxes: metros respecto de la meta donde empieza y termina la calle de boxes; lado 1 = izquierda, -1 = derecha.
export const CIRCUITOS = [
  { id: 'suzuka', nombre: 'Suzuka', gp: 'Gran Premio de Japón', lugar: 'Suzuka, Japón', largo: 5807, curvas: 18,
    nota: 'El único en forma de ocho. Las eses exigen ritmo y precisión.',
    inicio: 0, ancho: 6, escape: 13, sigma: 7, lado: -1, boxes: [-245, 215], ambiente: 'bosque', lluvia: .3,
    alturas: [[0, 6], [420, 0], [850, 8], [1330, 20], [1800, 27], [2080, 20], [2254, 9], [2450, 9], [2700, 14], [3100, 20], [3650, 24], [4150, 14], [4634, 18.5], [4900, 16], [5170, 15], [5500, 9]] },
  { id: 'monaco', nombre: 'Mónaco', gp: 'Gran Premio de Mónaco', lugar: 'Montecarlo, Mónaco', largo: 3337, curvas: 19,
    nota: 'Angosto y entre muros: cualquier error termina en la barrera.',
    inicio: 2440, ancho: 5.2, escape: 1.7, sigma: 4, lado: -1, boxes: [-215, 135], ambiente: 'ciudad', lluvia: .2, urbano: true, tunel: [630, 1000],
    alturas: [[0, 42], [160, 38], [380, 26], [560, 13], [800, 8], [1200, 4], [1600, 4], [2000, 4], [2440, 6], [2640, 8], [2900, 26], [3150, 40]] },
  { id: 'monza', nombre: 'Monza', gp: 'Gran Premio de Italia', lugar: 'Monza, Italia', largo: 5793, curvas: 11,
    nota: 'El templo de la velocidad: rectas largas y frenadas fuertes.',
    inicio: 0, ancho: 5.8, escape: 14, sigma: 5, lado: -1, boxes: [-245, 250], ambiente: 'bosque', lluvia: .2,
    alturas: [[0, 4], [650, 4], [1300, 8], [1840, 11], [2230, 13], [2570, 10], [3150, 2], [3650, 7], [4300, 5], [4900, 3]] },
  { id: 'interlagos', nombre: 'Interlagos', gp: 'Gran Premio de São Paulo', lugar: 'São Paulo, Brasil', largo: 4309, curvas: 15,
    nota: 'Corto, con desniveles y clima imprevisible. Se gira a la izquierda.',
    inicio: 0, ancho: 6, escape: 12, sigma: 5, lado: 1, boxes: [-250, 190], ambiente: 'pradera', lluvia: .45,
    alturas: [[0, 40], [240, 38], [420, 31], [700, 27], [1250, 18], [1450, 9], [1950, 22], [2300, 24], [2480, 15], [2740, 20], [2990, 8], [3220, 2], [3600, 12], [4000, 30]] },
  { id: 'vegas', nombre: 'Las Vegas', gp: 'Gran Premio de Las Vegas', lugar: 'Nevada, Estados Unidos', largo: 6201, curvas: 17,
    nota: 'De noche y a fondo por el Strip, con muros a los costados.',
    inicio: 0, ancho: 6.6, escape: 2.6, sigma: 6, lado: 1, boxes: [-222, 72], ambiente: 'noche', lluvia: .05, urbano: true,
    alturas: [[0, 3], [1500, 4], [3000, 2], [4600, 3]] },
];

// agarre: en seco y nuevo. vida: proporción de la carrera que dura.
export const GOMAS = {
  blando: { nombre: 'Blando', letra: 'S', color: '#e8202e', agarre: 1.000, vida: .50 },
  medio: { nombre: 'Medio', letra: 'M', color: '#ffd21f', agarre: .982, vida: .78 },
  duro: { nombre: 'Duro', letra: 'H', color: '#f2f2f2', agarre: .965, vida: 1.15 },
  inter: { nombre: 'Intermedio', letra: 'I', color: '#3bb54a', agarre: .88, vida: .9 },
  lluvia: { nombre: 'Lluvia', letra: 'W', color: '#2d7de0', agarre: .78, vida: 1 },
};
export const PUNTOS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
export const DIFICULTAD = {
  facil: { nombre: 'Fácil', ritmo: .90 },
  normal: { nombre: 'Normal', ritmo: .95 },
  dificil: { nombre: 'Difícil', ritmo: .99 },
};
