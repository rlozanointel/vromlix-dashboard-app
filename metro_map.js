/**
 * Visor Interactivo de Movilidad Integrada & Metro CDMX (Vromlix OS)
 * Pan & Zoom al cursor + Pellizco táctil + Buscador compacto y preciso
 */
(function () {
    'use strict';

    const ASSETS = {
        red: {
            src: './assets/metro/mapa_mi_2025_red.webp',
            width: 2440,
            height: 2440,
            label: 'Solo Red (2440×2440)'
        },
        completo: {
            src: './assets/metro/mapa_mi_2025_completo.jpg',
            width: 2551,
            height: 3402,
            label: 'Poster Completo + Horarios'
        }
    };

    // Coordenadas (x%, y%) calibradas y verificadas sobre mapa_mi_2025_red.webp
    const STATIONS = [
        // Línea 1
        { name: 'Observatorio', lines: 'Línea 1 · L12 (en obra) · El Insurgente', x: 13.5, y: 56.2 },
        { name: 'Tacubaya', lines: 'Línea 1 · L7 · L9 · MB2', x: 17.4, y: 54.34 },
        { name: 'Juanacatlán', lines: 'Línea 1', x: 20.5, y: 51.2 },
        { name: 'Chapultepec', lines: 'Línea 1', x: 23.8, y: 47.9 },
        { name: 'Sevilla', lines: 'Línea 1', x: 26.1, y: 45.49 },
        { name: 'Insurgentes', lines: 'Línea 1 · MB1', x: 29.1, y: 45.49 },
        { name: 'Cuauhtémoc', lines: 'Línea 1 · MB3', x: 32.1, y: 45.49 },
        { name: 'Balderas', lines: 'Línea 1 · L3 · MB3', x: 35.12, y: 45.49 },
        { name: 'Salto del Agua', lines: 'Línea 1 · L8 · Trole L1', x: 38.73, y: 45.49 },
        { name: 'Isabel la Católica', lines: 'Línea 1', x: 41.4, y: 45.49 },
        { name: 'Pino Suárez', lines: 'Línea 1 · L2 · MB4', x: 44.06, y: 45.49 },
        { name: 'Merced', lines: 'Línea 1 · MB4', x: 47.0, y: 45.49 },
        { name: 'Candelaria', lines: 'Línea 1 · L4', x: 50.0, y: 45.49 },
        { name: 'San Lázaro', lines: 'Línea 1 · LB · MB4 · MB5 · TAPO', x: 53.0, y: 45.49 },
        { name: 'Moctezuma', lines: 'Línea 1 · MB4', x: 56.2, y: 45.49 },
        { name: 'Balbuena', lines: 'Línea 1', x: 59.0, y: 45.49 },
        { name: 'Boulevard Puerto Aéreo', lines: 'Línea 1 · Trole L4', x: 61.8, y: 45.49 },
        { name: 'Gómez Farías', lines: 'Línea 1', x: 64.7, y: 45.49 },
        { name: 'Zaragoza', lines: 'Línea 1', x: 67.5, y: 45.49 },
        { name: 'Pantitlán', lines: 'Línea 1 · L5 · L9 · LA · MB4 · Trole L2', x: 70.78, y: 45.49 },

        // Línea 2
        { name: 'Cuatro Caminos', lines: 'Línea 2', x: 11.3, y: 36.6 },
        { name: 'Panteones', lines: 'Línea 2', x: 14.3, y: 36.6 },
        { name: 'Tacuba', lines: 'Línea 2 · L7', x: 17.4, y: 36.6 },
        { name: 'Cuitláhuac', lines: 'Línea 2', x: 20.5, y: 36.6 },
        { name: 'Popotla', lines: 'Línea 2', x: 23.4, y: 36.6 },
        { name: 'Colegio Militar', lines: 'Línea 2', x: 24.9, y: 38.1 },
        { name: 'Normal', lines: 'Línea 2', x: 27.0, y: 39.0 },
        { name: 'San Cosme', lines: 'Línea 2', x: 29.8, y: 39.0 },
        { name: 'Revolución', lines: 'Línea 2 · MB1 · MB4', x: 32.3, y: 39.0 },
        { name: 'Hidalgo', lines: 'Línea 2 · L3 · MB3 · MB4 · MB7', x: 35.12, y: 38.95 },
        { name: 'Bellas Artes', lines: 'Línea 2 · L8 · MB4 · Trole L1', x: 38.73, y: 38.95 },
        { name: 'Allende', lines: 'Línea 2', x: 41.4, y: 38.95 },
        { name: 'Zócalo / Tenochtitlán', lines: 'Línea 2', x: 44.06, y: 42.1 },
        { name: 'San Antonio Abad', lines: 'Línea 2', x: 44.06, y: 49.7 },
        { name: 'Chabacano', lines: 'Línea 2 · L8 · L9', x: 44.06, y: 54.34 },
        { name: 'Viaducto', lines: 'Línea 2', x: 44.06, y: 57.5 },
        { name: 'Xola', lines: 'Línea 2 · MB2', x: 44.06, y: 60.4 },
        { name: 'Villa de Cortés', lines: 'Línea 2 · Trole L9', x: 44.06, y: 63.3 },
        { name: 'Nativitas', lines: 'Línea 2', x: 44.06, y: 66.2 },
        { name: 'Portales', lines: 'Línea 2', x: 44.06, y: 69.1 },
        { name: 'Ermita', lines: 'Línea 2 · L12 · Trole L3', x: 44.06, y: 72.1 },
        { name: 'General Anaya', lines: 'Línea 2', x: 44.06, y: 74.8 },
        { name: 'Tasqueña', lines: 'Línea 2 · Tren Ligero · Trole L1 · Central Sur', x: 44.06, y: 77.7 },

        // Línea 3
        { name: 'Indios Verdes', lines: 'Línea 3 · MB1 · MB3 · MB7 · Cablebús L1', x: 41.4, y: 21.2 },
        { name: 'Deportivo 18 de Marzo', lines: 'Línea 3 · L6 · MB1 · MB3 · MB6', x: 41.1, y: 24.4 },
        { name: 'Potrero', lines: 'Línea 3 · MB1', x: 40.4, y: 27.6 },
        { name: 'La Raza', lines: 'Línea 3 · L5 · MB1 · MB3', x: 39.02, y: 30.66 },
        { name: 'Tlatelolco', lines: 'Línea 3', x: 36.3, y: 33.4 },
        { name: 'Guerrero', lines: 'Línea 3 · LB', x: 35.12, y: 35.1 },
        { name: 'Juárez', lines: 'Línea 3 · MB3 · MB4', x: 35.12, y: 42.2 },
        { name: 'Niños Héroes / Poder Judicial CDMX', lines: 'Línea 3', x: 35.12, y: 48.3 },
        { name: 'Hospital General', lines: 'Línea 3 · MB3', x: 35.12, y: 51.2 },
        { name: 'Centro Médico', lines: 'Línea 3 · L9 · MB3', x: 35.12, y: 54.34 },
        { name: 'Etiopía / Plaza de la Transparencia', lines: 'Línea 3 · MB2 · MB3', x: 35.12, y: 57.9 },
        { name: 'Eugenia', lines: 'Línea 3', x: 35.12, y: 61.8 },
        { name: 'División del Norte', lines: 'Línea 3 · MB3', x: 35.12, y: 65.2 },
        { name: 'Zapata', lines: 'Línea 3 · L12 · MB3', x: 31.8, y: 69.5 },
        { name: 'Coyoacán', lines: 'Línea 3', x: 29.9, y: 71.3 },
        { name: 'Viveros / Derechos Humanos', lines: 'Línea 3', x: 29.24, y: 73.7 },
        { name: 'Miguel Ángel de Quevedo', lines: 'Línea 3', x: 29.24, y: 77.0 },
        { name: 'Copilco', lines: 'Línea 3', x: 29.24, y: 80.3 },
        { name: 'Universidad', lines: 'Línea 3', x: 29.24, y: 83.6 },

        // Línea 4
        { name: 'Martín Carrera', lines: 'Línea 4 · L6 · MB6 · Trole L5', x: 50.0, y: 24.4 },
        { name: 'Talismán', lines: 'Línea 4', x: 50.0, y: 27.2 },
        { name: 'Bondojito', lines: 'Línea 4', x: 50.0, y: 30.2 },
        { name: 'Consulado', lines: 'Línea 4 · L5', x: 50.0, y: 33.65 },
        { name: 'Canal del Norte', lines: 'Línea 4', x: 50.0, y: 37.6 },
        { name: 'Morelos', lines: 'Línea 4 · LB', x: 50.0, y: 41.3 },
        { name: 'Fray Servando', lines: 'Línea 4', x: 50.0, y: 49.6 },
        { name: 'Jamaica', lines: 'Línea 4 · L9', x: 50.0, y: 54.34 },
        { name: 'Santa Anita', lines: 'Línea 4 · L8', x: 50.0, y: 57.4 },

        // Línea 5
        { name: 'Politécnico', lines: 'Línea 5 · Trole L8', x: 35.12, y: 21.3 },
        { name: 'Instituto del Petróleo', lines: 'Línea 5 · L6 · Trole L1', x: 35.12, y: 24.4 },
        { name: 'Autobuses del Norte', lines: 'Línea 5 · Trole L1 · Central Norte', x: 35.12, y: 27.6 },
        { name: 'Misterios', lines: 'Línea 5', x: 42.2, y: 32.0 },
        { name: 'Valle Gómez', lines: 'Línea 5', x: 46.0, y: 32.0 },
        { name: 'Eduardo Molina', lines: 'Línea 5', x: 53.5, y: 33.65 },
        { name: 'Aragón', lines: 'Línea 5', x: 56.6, y: 33.65 },
        { name: 'Oceanía', lines: 'Línea 5 · LB', x: 60.9, y: 35.3 },
        { name: 'Terminal Aérea', lines: 'Línea 5 · MB4 · AICM T1', x: 63.6, y: 38.3 },
        { name: 'Hangares', lines: 'Línea 5', x: 67.1, y: 41.8 },

        // Línea 6
        { name: 'El Rosario', lines: 'Línea 6 · L7 · MB6 · Trole L4/L6', x: 17.4, y: 24.4 },
        { name: 'Tezozómoc', lines: 'Línea 6', x: 20.2, y: 24.4 },
        { name: 'UAM-Azcapotzalco', lines: 'Línea 6', x: 23.1, y: 24.4 },
        { name: 'Ferrería / Arena Ciudad de México', lines: 'Línea 6 · Suburbano Fortuna', x: 25.9, y: 24.4 },
        { name: 'Norte 45', lines: 'Línea 6', x: 29.1, y: 24.4 },
        { name: 'Vallejo', lines: 'Línea 6', x: 32.3, y: 24.4 },
        { name: 'Lindavista', lines: 'Línea 6', x: 39.1, y: 24.4 },
        { name: 'La Villa-Basílica', lines: 'Línea 6 · MB6 · MB7', x: 45.5, y: 24.4 },

        // Línea 7
        { name: 'Aquiles Serdán', lines: 'Línea 7', x: 17.4, y: 27.6 },
        { name: 'Camarones', lines: 'Línea 7', x: 17.4, y: 30.8 },
        { name: 'Refinería', lines: 'Línea 7', x: 17.4, y: 33.7 },
        { name: 'San Joaquín', lines: 'Línea 7', x: 17.4, y: 40.3 },
        { name: 'Polanco', lines: 'Línea 7', x: 17.4, y: 43.3 },
        { name: 'Auditorio', lines: 'Línea 7 · MB7', x: 17.4, y: 46.7 },
        { name: 'Constituyentes', lines: 'Línea 7 · Cablebús L3 (Los Pinos)', x: 17.4, y: 50.0 },
        { name: 'San Pedro de los Pinos', lines: 'Línea 7', x: 20.35, y: 58.6 },
        { name: 'San Antonio', lines: 'Línea 7', x: 20.35, y: 62.4 },
        { name: 'Mixcoac', lines: 'Línea 7 · L12 · Trole L3', x: 20.35, y: 66.23 },
        { name: 'Barranca del Muerto', lines: 'Línea 7', x: 20.35, y: 70.6 },

        // Línea 8
        { name: 'Garibaldi / Lagunilla', lines: 'Línea 8 · LB · Trole L1', x: 38.73, y: 35.1 },
        { name: 'San Juan de Letrán', lines: 'Línea 8 · Trole L1', x: 38.73, y: 42.2 },
        { name: 'Doctores', lines: 'Línea 8', x: 38.73, y: 48.5 },
        { name: 'Obrera', lines: 'Línea 8 · Trole L2', x: 41.4, y: 51.4 },
        { name: 'La Viga', lines: 'Línea 8', x: 47.0, y: 57.4 },
        { name: 'Coyuya', lines: 'Línea 8 · MB2', x: 52.97, y: 57.4 },
        { name: 'Iztacalco', lines: 'Línea 8', x: 55.98, y: 60.5 },
        { name: 'Apatlaco', lines: 'Línea 8', x: 55.98, y: 63.2 },
        { name: 'Aculco', lines: 'Línea 8', x: 55.98, y: 65.8 },
        { name: 'Escuadrón 201', lines: 'Línea 8 · MB5', x: 55.98, y: 68.5 },
        { name: 'Atlalilco', lines: 'Línea 8 · L12', x: 55.98, y: 72.13 },
        { name: 'Iztapalapa', lines: 'Línea 8', x: 59.0, y: 72.13 },
        { name: 'Cerro de la Estrella', lines: 'Línea 8', x: 62.0, y: 72.13 },
        { name: 'UAM-I', lines: 'Línea 8', x: 65.0, y: 72.13 },
        { name: 'Constitución de 1917', lines: 'Línea 8 · Cablebús L2 · Trole L10', x: 67.79, y: 72.13 },

        // Línea 9
        { name: 'Patriotismo', lines: 'Línea 9 · MB2', x: 23.6, y: 54.34 },
        { name: 'Chilpancingo', lines: 'Línea 9 · MB1', x: 29.5, y: 54.34 },
        { name: 'Lázaro Cárdenas', lines: 'Línea 9 · Trole L1', x: 39.6, y: 54.34 },
        { name: 'Mixiuhca', lines: 'Línea 9', x: 54.4, y: 54.34 },
        { name: 'Velódromo', lines: 'Línea 9', x: 59.4, y: 54.34 },
        { name: 'Ciudad Deportiva', lines: 'Línea 9', x: 63.8, y: 52.0 },
        { name: 'Puebla', lines: 'Línea 9', x: 67.1, y: 48.7 },

        // Línea A
        { name: 'Agrícola Oriental', lines: 'Línea A', x: 74.0, y: 49.0 },
        { name: 'Canal de San Juan', lines: 'Línea A · MB2', x: 76.9, y: 51.9 },
        { name: 'Tepalcates', lines: 'Línea A · MB2', x: 80.0, y: 54.9 },
        { name: 'Guelatao', lines: 'Línea A', x: 83.0, y: 58.0 },
        { name: 'Peñón Viejo', lines: 'Línea A', x: 86.0, y: 61.0 },
        { name: 'Acatitla', lines: 'Línea A', x: 89.0, y: 63.9 },
        { name: 'Santa Marta', lines: 'Línea A · Cablebús L2 · Trole L10/L11', x: 91.9, y: 66.8 },
        { name: 'Los Reyes', lines: 'Línea A', x: 94.8, y: 70.0 },
        { name: 'La Paz', lines: 'Línea A', x: 94.8, y: 73.1 },

        // Línea B
        { name: 'Buenavista', lines: 'Línea B · Suburbano · MB1 · MB3 · MB4', x: 32.3, y: 36.4 },
        { name: 'Lagunilla', lines: 'Línea B', x: 44.1, y: 35.1 },
        { name: 'Tepito', lines: 'Línea B', x: 47.0, y: 38.2 },
        { name: 'Ricardo Flores Magón', lines: 'Línea B', x: 55.4, y: 41.3 },
        { name: 'Romero Rubio', lines: 'Línea B', x: 57.9, y: 38.5 },
        { name: 'Deportivo Oceanía', lines: 'Línea B', x: 65.2, y: 32.3 },
        { name: 'Bosque de Aragón', lines: 'Línea B', x: 68.2, y: 29.3 },
        { name: 'Villa de Aragón', lines: 'Línea B · MB6', x: 70.47, y: 26.6 },
        { name: 'Nezahualcóyotl', lines: 'Línea B', x: 70.47, y: 23.6 },
        { name: 'Impulsora', lines: 'Línea B', x: 70.47, y: 20.6 },
        { name: 'Río de los Remedios', lines: 'Línea B', x: 70.47, y: 17.7 },
        { name: 'Múzquiz', lines: 'Línea B', x: 70.47, y: 14.8 },
        { name: 'Ecatepec', lines: 'Línea B', x: 70.47, y: 11.9 },
        { name: 'Olímpica', lines: 'Línea B', x: 70.47, y: 8.9 },
        { name: 'Plaza Aragón', lines: 'Línea B', x: 70.47, y: 6.0 },
        { name: 'Ciudad Azteca', lines: 'Línea B · Mexibús L1/L4', x: 70.47, y: 3.3 },

        // Línea 12
        { name: 'Insurgentes Sur', lines: 'Línea 12 · MB1', x: 24.6, y: 66.2 },
        { name: 'Hospital 20 de Noviembre', lines: 'Línea 12', x: 28.5, y: 66.2 },
        { name: 'Parque de los Venados', lines: 'Línea 12', x: 35.12, y: 72.13 },
        { name: 'Eje Central', lines: 'Línea 12 · Trole L1', x: 39.7, y: 72.13 },
        { name: 'Mexicaltzingo', lines: 'Línea 12', x: 50.0, y: 72.13 },
        { name: 'Culhuacán', lines: 'Línea 12', x: 55.98, y: 75.1 },
        { name: 'San Andrés Tomatlán', lines: 'Línea 12', x: 55.98, y: 77.8 },
        { name: 'Lomas Estrella', lines: 'Línea 12', x: 58.9, y: 81.05 },
        { name: 'Calle 11', lines: 'Línea 12', x: 62.2, y: 81.05 },
        { name: 'Periférico Oriente', lines: 'Línea 12', x: 65.5, y: 81.05 },
        { name: 'Tezonco', lines: 'Línea 12', x: 68.8, y: 81.05 },
        { name: 'Olivos', lines: 'Línea 12', x: 72.1, y: 81.05 },
        { name: 'Nopalera', lines: 'Línea 12', x: 75.1, y: 81.05 },
        { name: 'Zapotitlán', lines: 'Línea 12', x: 78.7, y: 81.05 },
        { name: 'Tlaltenco', lines: 'Línea 12', x: 81.2, y: 83.6 },
        { name: 'Tláhuac', lines: 'Línea 12', x: 83.9, y: 86.2 },

        // Otros sistemas de Movilidad Integrada
        { name: 'Santa Fe (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 5.3, y: 72.0 },
        { name: 'Zinacantepec (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 4.0, y: 80.6 },
        { name: 'Vasco de Quiroga (Cablebús L3)', lines: 'Cablebús L3 · El Insurgente', x: 6.5, y: 63.3 },
        { name: 'Los Pinos / Constituyentes (Cablebús L3)', lines: 'Cablebús L3 · Metro L7', x: 14.5, y: 49.9 },
        { name: 'Cuautepec (Cablebús L1)', lines: 'Cablebús L1', x: 38.2, y: 6.5 },
        { name: 'Xochimilco (Tren Ligero)', lines: 'Tren Ligero', x: 64.0, y: 94.8 },
        { name: 'Estadio Azteca (Tren Ligero)', lines: 'Tren Ligero · Trole L12', x: 47.5, y: 89.2 },
        { name: 'Chalco (Trolebús L11)', lines: 'Trolebús L11 (en expansión)', x: 96.2, y: 82.0 },
        { name: 'Cuautitlán (Tren Suburbano)', lines: 'Tren Suburbano S1', x: 20.3, y: 3.6 },
        { name: 'Aeropuerto Int. Benito Juárez (AICM)', lines: 'MB4 · Terminal Aérea L5', x: 69.1, y: 37.6 }
    ];

    let dialog = null;
    let viewport = null;
    let stage = null;
    let img = null;
    let pinEl = null;
    let pinLabelEl = null;
    let zoomBadge = null;
    let searchInput = null;
    let searchResults = null;
    let modeBtn = null;

    let currentMode = 'red';
    let scale = 1;
    let minScale = 0.2;
    let maxScale = 6;
    let tx = 0;
    let ty = 0;
    let activePin = null;
    let pendingFocusStation = null;

    const activePointers = new Map();
    let prevPinchDist = 0;
    let prevMidX = 0;
    let prevMidY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
    let lastTouchDoubleTapAt = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    function normalizeText(str) {
        return (str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function applyTransform(animate) {
        if (!stage) return;
        stage.style.transition = animate ? 'transform 0.30s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
        stage.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
        if (zoomBadge) {
            zoomBadge.textContent = `${Math.round(scale * 100)}%`;
        }
        updatePinScreenPosition();
    }

    function updatePinScreenPosition() {
        if (!pinEl || !activePin || currentMode !== 'red') {
            if (pinEl) pinEl.classList.add('hidden');
            return;
        }
        const asset = ASSETS.red;
        const px = (activePin.x / 100) * asset.width;
        const py = (activePin.y / 100) * asset.height;
        pinEl.style.left = `${px}px`;
        pinEl.style.top = `${py}px`;
        pinEl.style.transform = `scale(${Math.max(0.45, Math.min(1.6, 1 / scale))})`;
        pinEl.classList.remove('hidden');
    }

    function clampTranslation() {
        if (!viewport) return;
        const asset = ASSETS[currentMode];
        const vw = viewport.clientWidth;
        const vh = viewport.clientHeight;
        const sw = asset.width * scale;
        const sh = asset.height * scale;

        if (sw <= vw) {
            tx = (vw - sw) / 2;
        } else {
            const margin = Math.min(140, vw * 0.25);
            tx = Math.min(margin, Math.max(vw - sw - margin, tx));
        }

        if (sh <= vh) {
            ty = (vh - sh) / 2;
        } else {
            const margin = Math.min(140, vh * 0.25);
            ty = Math.min(margin, Math.max(vh - sh - margin, ty));
        }
    }

    function fitToViewport(animate) {
        if (!viewport) return;
        const asset = ASSETS[currentMode];
        const vw = viewport.clientWidth || window.innerWidth || 900;
        const vh = viewport.clientHeight || window.innerHeight * 0.75 || 600;
        minScale = Math.min((vw - 16) / asset.width, (vh - 16) / asset.height);
        scale = minScale;
        tx = (vw - asset.width * scale) / 2;
        ty = (vh - asset.height * scale) / 2;
        applyTransform(animate);
    }

    function zoomAt(factor, clientX, clientY, animate) {
        if (!viewport) return;
        const rect = viewport.getBoundingClientRect();
        const cx = clientX !== undefined ? clientX - rect.left : rect.width / 2;
        const cy = clientY !== undefined ? clientY - rect.top : rect.height / 2;

        const prevScale = scale;
        const nextScale = Math.min(maxScale, Math.max(minScale * 0.85, scale * factor));
        if (Math.abs(nextScale - prevScale) < 0.0001) return;

        const imgX = (cx - tx) / prevScale;
        const imgY = (cy - ty) / prevScale;

        scale = nextScale;
        tx = cx - imgX * scale;
        ty = cy - imgY * scale;
        clampTranslation();
        applyTransform(animate);
    }

    function focusStation(station) {
        if (!station || !viewport) return;
        hideSearchResults();
        if (currentMode !== 'red') {
            pendingFocusStation = station;
            setMode('red', false);
            return;
        }
        activePin = station;
        if (pinLabelEl) {
            pinLabelEl.innerHTML = `<strong>${station.name}</strong><span>${station.lines}</span>`;
        }
        const asset = ASSETS.red;
        const vw = viewport.clientWidth || window.innerWidth || 900;
        const vh = viewport.clientHeight || window.innerHeight * 0.75 || 600;
        minScale = Math.min((vw - 16) / asset.width, (vh - 16) / asset.height);
        const targetScale = Math.max(scale, Math.min(2.6, Math.max(1.25, minScale * 3.1)));
        scale = targetScale;

        const px = (station.x / 100) * asset.width;
        const py = (station.y / 100) * asset.height;
        tx = vw / 2 - px * scale;
        ty = vh / 2 - py * scale;
        clampTranslation();
        applyTransform(true);
    }

    function findStation(query) {
        const q = normalizeText(query);
        if (!q) return null;
        return (
            STATIONS.find(s => normalizeText(s.name) === q) ||
            STATIONS.find(s => normalizeText(s.name).startsWith(q)) ||
            STATIONS.find(s => normalizeText(s.name).includes(q))
        );
    }

    function getMatchingStations(query) {
        const q = normalizeText(query);
        if (!q) return [];
        const starts = [];
        const contains = [];
        for (const s of STATIONS) {
            const n = normalizeText(s.name);
            if (n.startsWith(q)) starts.push(s);
            else if (n.includes(q)) contains.push(s);
        }
        return starts.concat(contains).slice(0, 6);
    }

    function hideSearchResults() {
        if (searchResults) {
            searchResults.classList.add('hidden');
            searchResults.innerHTML = '';
        }
    }

    function renderSearchResults(query) {
        if (!searchResults) return;
        const matches = getMatchingStations(query);
        if (!matches.length) {
            hideSearchResults();
            return;
        }
        searchResults.innerHTML = matches
            .map((s, idx) => `<button type="button" class="metro-search-option" role="option" data-idx="${idx}"><strong>${s.name}</strong><span>${s.lines}</span></button>`)
            .join('');
        searchResults.querySelectorAll('.metro-search-option').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                const chosen = matches[idx];
                if (searchInput) {
                    searchInput.value = chosen.name;
                    searchInput.blur();
                }
                focusStation(chosen);
            });
        });
        searchResults.classList.remove('hidden');
    }

    function setMode(mode, resetView = true) {
        if (!ASSETS[mode]) return;
        currentMode = mode;
        const asset = ASSETS[mode];
        if (stage) {
            stage.style.width = `${asset.width}px`;
            stage.style.height = `${asset.height}px`;
        }
        if (modeBtn) {
            modeBtn.textContent = mode === 'red' ? '📋 Ver con Horarios' : '🗺️ Solo Red (Más grande)';
        }
        if (mode !== 'red') {
            activePin = null;
            if (pinEl) pinEl.classList.add('hidden');
        }
        if (img) {
            img.width = asset.width;
            img.height = asset.height;
            if (img.getAttribute('src') !== asset.src) {
                img.src = asset.src;
            }
        }
        if (resetView) {
            requestAnimationFrame(() => fitToViewport(false));
        }
    }

    function openMetroModal(initialQuery) {
        if (!dialog) return;
        if (!dialog.open) {
            dialog.showModal();
        }
        hideSearchResults();
        if (!img.getAttribute('src')) {
            setMode('red', false);
        }
        requestAnimationFrame(() => {
            fitToViewport(false);
            if (initialQuery) {
                const match = findStation(initialQuery);
                if (match) {
                    if (searchInput) searchInput.value = match.name;
                    focusStation(match);
                }
            }
        });
    }

    function closeMetroModal() {
        hideSearchResults();
        if (dialog && dialog.open) {
            dialog.close();
        }
    }

    function getPinchStats() {
        const pts = Array.from(activePointers.values());
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        return {
            dist: Math.hypot(dx, dy) || 1,
            midX: (pts[0].x + pts[1].x) / 2,
            midY: (pts[0].y + pts[1].y) / 2
        };
    }

    function init() {
        dialog = document.getElementById('metro-map-dialog');
        viewport = document.getElementById('metro-viewport');
        stage = document.getElementById('metro-stage');
        img = document.getElementById('metro-map-img');
        pinEl = document.getElementById('metro-station-pin');
        pinLabelEl = document.getElementById('metro-station-pin-label');
        zoomBadge = document.getElementById('metro-zoom-badge');
        searchInput = document.getElementById('metro-station-search');
        searchResults = document.getElementById('metro-search-results');
        modeBtn = document.getElementById('btn-metro-toggle-mode');

        if (!dialog || !viewport || !stage || !img) return;

        img.addEventListener('load', () => {
            if (!dialog.open) return;
            if (pendingFocusStation) {
                const target = pendingFocusStation;
                pendingFocusStation = null;
                focusStation(target);
            } else if (!activePin) {
                fitToViewport(false);
            }
        });

        const openBtn = document.getElementById('btn-open-metro-map');
        if (openBtn) openBtn.addEventListener('click', () => openMetroModal());

        const closeBtn = document.getElementById('btn-close-metro-map');
        if (closeBtn) closeBtn.addEventListener('click', closeMetroModal);

        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) {
                closeMetroModal();
                return;
            }
            if (searchResults && !e.target.closest('.metro-search-box')) {
                hideSearchResults();
            }
        });

        const btnZoomIn = document.getElementById('btn-metro-zoom-in');
        const btnZoomOut = document.getElementById('btn-metro-zoom-out');
        const btnFit = document.getElementById('btn-metro-fit');
        const btnClearPin = document.getElementById('btn-metro-clear-search');

        if (btnZoomIn) btnZoomIn.addEventListener('click', () => zoomAt(1.42, undefined, undefined, true));
        if (btnZoomOut) btnZoomOut.addEventListener('click', () => zoomAt(1 / 1.42, undefined, undefined, true));
        if (btnFit) {
            btnFit.addEventListener('click', () => {
                hideSearchResults();
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
            });
        }
        if (modeBtn) {
            modeBtn.addEventListener('click', () => {
                hideSearchResults();
                setMode(currentMode === 'red' ? 'completo' : 'red', true);
            });
        }
        if (btnClearPin && searchInput) {
            btnClearPin.addEventListener('click', () => {
                searchInput.value = '';
                hideSearchResults();
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
                searchInput.focus();
            });
        }

        // Buscador compacto solo al escribir (sin tapar el mapa por defecto)
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                renderSearchResults(searchInput.value);
            });
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const match = findStation(searchInput.value);
                    if (match) {
                        searchInput.value = match.name;
                        focusStation(match);
                        searchInput.blur();
                    }
                } else if (e.key === 'Escape') {
                    if (searchResults && !searchResults.classList.contains('hidden')) {
                        e.stopPropagation();
                        hideSearchResults();
                    }
                }
            });
        }

        dialog.querySelectorAll('[data-metro-jump]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.getAttribute('data-metro-jump');
                const match = findStation(target);
                if (match) {
                    if (searchInput) searchInput.value = match.name;
                    focusStation(match);
                }
            });
        });

        // Rueda del ratón (+40% por giro hacia el cursor)
        viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
            hideSearchResults();
            const factor = e.deltaY < 0 ? 1.40 : 1 / 1.40;
            zoomAt(factor, e.clientX, e.clientY, false);
        }, { passive: false });

        // Doble clic en escritorio (acerca 3.0x; ignora doble clic sintético del celular)
        viewport.addEventListener('dblclick', (e) => {
            if (Date.now() - lastTouchDoubleTapAt < 450) return;
            if (scale < minScale * 2.2) {
                zoomAt(3.0, e.clientX, e.clientY, true);
            } else {
                fitToViewport(true);
            }
        });

        // Arrastrar con 1 dedo/ratón, pellizco con 2 dedos y doble toque en celular
        viewport.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            hideSearchResults();
            if (searchInput && document.activeElement === searchInput) {
                searchInput.blur();
            }
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            try { viewport.setPointerCapture(e.pointerId); } catch (_) {}

            if (activePointers.size === 1) {
                pointerDownX = e.clientX;
                pointerDownY = e.clientY;
                viewport.classList.add('is-dragging');
            } else if (activePointers.size === 2) {
                const stats = getPinchStats();
                prevPinchDist = stats.dist;
                prevMidX = stats.midX;
                prevMidY = stats.midY;
            }
        });

        viewport.addEventListener('pointermove', (e) => {
            if (!activePointers.has(e.pointerId)) return;
            const prev = activePointers.get(e.pointerId);
            const dx = e.clientX - prev.x;
            const dy = e.clientY - prev.y;
            activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (activePointers.size === 1) {
                tx += dx;
                ty += dy;
                clampTranslation();
                applyTransform(false);
            } else if (activePointers.size === 2) {
                const stats = getPinchStats();
                const ratio = stats.dist / (prevPinchDist || stats.dist);
                const rect = viewport.getBoundingClientRect();
                const cx = stats.midX - rect.left;
                const cy = stats.midY - rect.top;

                tx += stats.midX - prevMidX;
                ty += stats.midY - prevMidY;

                const prevScale = scale;
                const nextScale = Math.min(maxScale, Math.max(minScale * 0.85, scale * ratio));
                const imgX = (cx - tx) / prevScale;
                const imgY = (cy - ty) / prevScale;
                scale = nextScale;
                tx = cx - imgX * scale;
                ty = cy - imgY * scale;

                clampTranslation();
                applyTransform(false);

                prevPinchDist = stats.dist;
                prevMidX = stats.midX;
                prevMidY = stats.midY;
            }
        });

        const stopPointer = (e) => {
            const wasSingleTouch = e.pointerType === 'touch' && activePointers.size === 1;
            activePointers.delete(e.pointerId);
            try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}

            if (activePointers.size === 0) {
                viewport.classList.remove('is-dragging');
                if (wasSingleTouch && Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) < 22) {
                    const now = Date.now();
                    if (now - lastTapTime < 350 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 42) {
                        lastTouchDoubleTapAt = now;
                        if (scale < minScale * 2.2) {
                            zoomAt(3.0, e.clientX, e.clientY, true);
                        } else {
                            fitToViewport(true);
                        }
                        lastTapTime = 0;
                    } else {
                        lastTapTime = now;
                        lastTapX = e.clientX;
                        lastTapY = e.clientY;
                    }
                }
            } else if (activePointers.size === 2) {
                const stats = getPinchStats();
                prevPinchDist = stats.dist;
                prevMidX = stats.midX;
                prevMidY = stats.midY;
            }
        };

        viewport.addEventListener('pointerup', stopPointer);
        viewport.addEventListener('pointercancel', stopPointer);

        document.addEventListener('keydown', (e) => {
            if (e.altKey && (e.key === 'm' || e.key === 'M')) {
                e.preventDefault();
                if (dialog.open) {
                    closeMetroModal();
                } else {
                    openMetroModal();
                }
            }
        });

        window.addEventListener('resize', () => {
            if (dialog.open && !activePin) fitToViewport(false);
        });

        const params = new URLSearchParams(window.location.search);
        if (params.get('metro') === '1' || window.location.hash === '#metro') {
            setTimeout(() => openMetroModal(params.get('estacion') || ''), 120);
        }

        window.openMetroModal = openMetroModal;
        window.closeMetroModal = closeMetroModal;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
