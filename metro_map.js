/**
 * Visor Interactivo de Movilidad Integrada & Metro CDMX (Vromlix OS)
 * Pan & Zoom al cursor + Pellizco táctil (pinch-to-zoom) + Buscador de estaciones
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

    // Coordenadas (x%, y%) calibradas sobre mapa_mi_2025_red.webp
    const STATIONS = [
        // Línea 1
        { name: 'Observatorio', lines: 'L1 · L12 (en obra) · El Insurgente', x: 13.5, y: 56.2 },
        { name: 'Tacubaya', lines: 'L1 · L7 · L9 · MB2', x: 17.4, y: 54.34 },
        { name: 'Juanacatlán', lines: 'L1', x: 20.5, y: 51.2 },
        { name: 'Chapultepec', lines: 'L1', x: 23.8, y: 47.9 },
        { name: 'Sevilla', lines: 'L1', x: 26.1, y: 45.49 },
        { name: 'Insurgentes', lines: 'L1 · MB1', x: 29.1, y: 45.49 },
        { name: 'Cuauhtémoc', lines: 'L1 · MB3', x: 32.1, y: 45.49 },
        { name: 'Balderas', lines: 'L1 · L3 · MB3', x: 35.12, y: 45.49 },
        { name: 'Salto del Agua', lines: 'L1 · L8 · Trole L1', x: 38.73, y: 45.49 },
        { name: 'Isabel la Católica', lines: 'L1', x: 41.4, y: 45.49 },
        { name: 'Pino Suárez', lines: 'L1 · L2 · MB4', x: 44.06, y: 45.49 },
        { name: 'Merced', lines: 'L1 · MB4', x: 47.0, y: 45.49 },
        { name: 'Candelaria', lines: 'L1 · L4', x: 50.0, y: 45.49 },
        { name: 'San Lázaro', lines: 'L1 · LB · MB4 · MB5 · TAPO', x: 52.97, y: 45.49 },
        { name: 'Moctezuma', lines: 'L1 · MB4', x: 56.2, y: 45.49 },
        { name: 'Balbuena', lines: 'L1', x: 59.0, y: 45.49 },
        { name: 'Boulevard Puerto Aéreo', lines: 'L1 · Trole L4', x: 61.8, y: 45.49 },
        { name: 'Gómez Farías', lines: 'L1', x: 64.7, y: 45.49 },
        { name: 'Zaragoza', lines: 'L1', x: 67.5, y: 45.49 },
        { name: 'Pantitlán', lines: 'L1 · L5 · L9 · LA · MB4 · Trole L2', x: 70.78, y: 45.49 },

        // Línea 2
        { name: 'Cuatro Caminos', lines: 'L2', x: 11.3, y: 36.6 },
        { name: 'Panteones', lines: 'L2', x: 14.3, y: 36.6 },
        { name: 'Tacuba', lines: 'L2 · L7', x: 17.4, y: 36.6 },
        { name: 'Cuitláhuac', lines: 'L2', x: 20.5, y: 36.6 },
        { name: 'Popotla', lines: 'L2', x: 23.4, y: 36.6 },
        { name: 'Colegio Militar', lines: 'L2', x: 25.5, y: 37.8 },
        { name: 'Normal', lines: 'L2', x: 27.2, y: 38.95 },
        { name: 'San Cosme', lines: 'L2', x: 29.7, y: 38.95 },
        { name: 'Revolución', lines: 'L2 · MB1 · MB4', x: 32.2, y: 38.95 },
        { name: 'Hidalgo', lines: 'L2 · L3 · MB3 · MB4 · MB7', x: 35.12, y: 38.95 },
        { name: 'Bellas Artes', lines: 'L2 · L8 · MB4 · Trole L1', x: 38.73, y: 38.95 },
        { name: 'Allende', lines: 'L2', x: 41.4, y: 38.95 },
        { name: 'Zócalo / Tenochtitlán', lines: 'L2', x: 44.06, y: 42.1 },
        { name: 'San Antonio Abad', lines: 'L2', x: 44.06, y: 49.7 },
        { name: 'Chabacano', lines: 'L2 · L8 · L9', x: 44.06, y: 54.34 },
        { name: 'Viaducto', lines: 'L2', x: 44.06, y: 57.8 },
        { name: 'Xola', lines: 'L2 · MB2', x: 44.06, y: 61.2 },
        { name: 'Villa de Cortés', lines: 'L2 · Trole L9', x: 44.06, y: 64.5 },
        { name: 'Nativitas', lines: 'L2', x: 44.06, y: 67.6 },
        { name: 'Portales', lines: 'L2', x: 44.06, y: 70.8 },
        { name: 'Ermita', lines: 'L2 · L12 · Trole L3', x: 44.06, y: 74.1 },
        { name: 'General Anaya', lines: 'L2', x: 44.06, y: 77.5 },
        { name: 'Tasqueña', lines: 'L2 · Tren Ligero · Trole L1 · Central Sur', x: 44.06, y: 81.05 },

        // Línea 3
        { name: 'Indios Verdes', lines: 'L3 · MB1 · MB3 · MB7 · Cablebús L1 · Mexibús L4', x: 42.54, y: 21.84 },
        { name: 'Deportivo 18 de Marzo', lines: 'L3 · L6 · MB1 · MB3 · MB6', x: 42.54, y: 25.8 },
        { name: 'Potrero', lines: 'L3 · MB1', x: 40.9, y: 28.2 },
        { name: 'La Raza', lines: 'L3 · L5 · MB1 · MB3', x: 39.02, y: 30.66 },
        { name: 'Tlatelolco', lines: 'L3', x: 36.7, y: 33.2 },
        { name: 'Guerrero', lines: 'L3 · LB', x: 35.12, y: 35.1 },
        { name: 'Juárez', lines: 'L3 · MB3 · MB4', x: 35.12, y: 42.2 },
        { name: 'Niños Héroes / Poder Judicial CDMX', lines: 'L3', x: 35.12, y: 48.3 },
        { name: 'Hospital General', lines: 'L3 · MB3', x: 35.12, y: 51.2 },
        { name: 'Centro Médico', lines: 'L3 · L9 · MB3', x: 35.12, y: 54.34 },
        { name: 'Etiopía / Plaza de la Transparencia', lines: 'L3 · MB2 · MB3', x: 35.12, y: 58.2 },
        { name: 'Eugenia', lines: 'L3', x: 35.12, y: 62.3 },
        { name: 'División del Norte', lines: 'L3 · MB3', x: 35.12, y: 65.8 },
        { name: 'Zapata', lines: 'L3 · L12 · MB3', x: 32.7, y: 69.5 },
        { name: 'Coyoacán', lines: 'L3', x: 30.8, y: 71.4 },
        { name: 'Viveros / Derechos Humanos', lines: 'L3', x: 29.24, y: 73.5 },
        { name: 'Miguel Ángel de Quevedo', lines: 'L3', x: 29.24, y: 77.1 },
        { name: 'Copilco', lines: 'L3', x: 29.24, y: 80.7 },
        { name: 'Universidad', lines: 'L3', x: 29.24, y: 84.3 },

        // Línea 4
        { name: 'Martín Carrera', lines: 'L4 · L6 · MB6 · Trole L5', x: 50.0, y: 25.8 },
        { name: 'Talismán', lines: 'L4', x: 50.0, y: 28.4 },
        { name: 'Bondojito', lines: 'L4', x: 50.0, y: 31.0 },
        { name: 'Consulado', lines: 'L4 · L5', x: 50.0, y: 33.65 },
        { name: 'Canal del Norte', lines: 'L4', x: 50.0, y: 38.0 },
        { name: 'Morelos', lines: 'L4 · LB', x: 50.0, y: 41.5 },
        { name: 'Fray Servando', lines: 'L4', x: 50.0, y: 49.6 },
        { name: 'Jamaica', lines: 'L4 · L9', x: 50.0, y: 54.34 },
        { name: 'Santa Anita', lines: 'L4 · L8', x: 50.0, y: 57.4 },

        // Línea 5
        { name: 'Politécnico', lines: 'L5 · Trole L8', x: 35.23, y: 22.8 },
        { name: 'Instituto del Petróleo', lines: 'L5 · L6 · Trole L1', x: 35.23, y: 25.8 },
        { name: 'Autobuses del Norte', lines: 'L5 · Trole L1 · Central Norte', x: 36.6, y: 28.3 },
        { name: 'Misterios', lines: 'L5', x: 42.3, y: 32.0 },
        { name: 'Valle Gómez', lines: 'L5', x: 46.1, y: 32.0 },
        { name: 'Eduardo Molina', lines: 'L5', x: 53.5, y: 33.65 },
        { name: 'Aragón', lines: 'L5', x: 56.6, y: 33.65 },
        { name: 'Oceanía', lines: 'L5 · LB', x: 60.9, y: 36.6 },
        { name: 'Terminal Aérea', lines: 'L5 · MB4 · AICM T1', x: 63.8, y: 39.5 },
        { name: 'Hangares', lines: 'L5', x: 67.1, y: 42.6 },

        // Línea 6
        { name: 'El Rosario', lines: 'L6 · L7 · MB6 · Trole L4/L6', x: 17.4, y: 25.8 },
        { name: 'Tezozómoc', lines: 'L6', x: 20.1, y: 25.8 },
        { name: 'UAM-Azcapotzalco', lines: 'L6', x: 23.0, y: 25.8 },
        { name: 'Ferrería / Arena Ciudad de México', lines: 'L6 · Suburbano Fortuna', x: 26.0, y: 25.8 },
        { name: 'Norte 45', lines: 'L6', x: 29.2, y: 25.8 },
        { name: 'Vallejo', lines: 'L6', x: 32.4, y: 25.8 },
        { name: 'Lindavista', lines: 'L6', x: 39.2, y: 25.8 },
        { name: 'La Villa-Basílica', lines: 'L6 · MB6 · MB7', x: 46.2, y: 25.8 },

        // Línea 7
        { name: 'Aquiles Serdán', lines: 'L7', x: 17.4, y: 28.1 },
        { name: 'Camarones', lines: 'L7', x: 17.4, y: 31.0 },
        { name: 'Refinería', lines: 'L7', x: 17.4, y: 33.8 },
        { name: 'San Joaquín', lines: 'L7', x: 17.4, y: 40.3 },
        { name: 'Polanco', lines: 'L7', x: 17.4, y: 43.3 },
        { name: 'Auditorio', lines: 'L7 · MB7', x: 17.4, y: 46.7 },
        { name: 'Constituyentes', lines: 'L7 · Cablebús L3 (Los Pinos)', x: 17.4, y: 50.0 },
        { name: 'San Pedro de los Pinos', lines: 'L7', x: 20.35, y: 58.6 },
        { name: 'San Antonio', lines: 'L7', x: 20.35, y: 62.4 },
        { name: 'Mixcoac', lines: 'L7 · L12 · Trole L3', x: 20.35, y: 66.23 },
        { name: 'Barranca del Muerto', lines: 'L7', x: 20.35, y: 70.6 },

        // Línea 8
        { name: 'Garibaldi / Lagunilla', lines: 'L8 · LB · Trole L1', x: 38.73, y: 35.1 },
        { name: 'San Juan de Letrán', lines: 'L8 · Trole L1', x: 38.73, y: 42.2 },
        { name: 'Doctores', lines: 'L8', x: 38.73, y: 48.5 },
        { name: 'Obrera', lines: 'L8 · Trole L2', x: 41.4, y: 51.4 },
        { name: 'La Viga', lines: 'L8', x: 47.0, y: 57.4 },
        { name: 'Coyuya', lines: 'L8 · MB2', x: 52.97, y: 57.4 },
        { name: 'Iztacalco', lines: 'L8', x: 55.98, y: 60.5 },
        { name: 'Apatlaco', lines: 'L8', x: 55.98, y: 63.2 },
        { name: 'Aculco', lines: 'L8', x: 55.98, y: 65.8 },
        { name: 'Escuadrón 201', lines: 'L8 · MB5', x: 55.98, y: 68.5 },
        { name: 'Atlalilco', lines: 'L8 · L12', x: 55.98, y: 72.13 },
        { name: 'Iztapalapa', lines: 'L8', x: 59.0, y: 72.13 },
        { name: 'Cerro de la Estrella', lines: 'L8', x: 62.0, y: 72.13 },
        { name: 'UAM-I', lines: 'L8', x: 65.0, y: 72.13 },
        { name: 'Constitución de 1917', lines: 'L8 · Cablebús L2 · Trole L10', x: 67.79, y: 72.13 },

        // Línea 9
        { name: 'Patriotismo', lines: 'L9 · MB2', x: 23.6, y: 54.34 },
        { name: 'Chilpancingo', lines: 'L9 · MB1', x: 29.5, y: 54.34 },
        { name: 'Lázaro Cárdenas', lines: 'L9 · Trole L1', x: 39.6, y: 54.34 },
        { name: 'Mixiuhca', lines: 'L9', x: 54.4, y: 54.34 },
        { name: 'Velódromo', lines: 'L9', x: 59.4, y: 54.34 },
        { name: 'Ciudad Deportiva', lines: 'L9', x: 63.8, y: 52.0 },
        { name: 'Puebla', lines: 'L9', x: 67.1, y: 48.7 },

        // Línea A
        { name: 'Agrícola Oriental', lines: 'LA', x: 74.0, y: 49.0 },
        { name: 'Canal de San Juan', lines: 'LA · MB2', x: 76.9, y: 51.9 },
        { name: 'Tepalcates', lines: 'LA · MB2', x: 80.0, y: 54.9 },
        { name: 'Guelatao', lines: 'LA', x: 83.0, y: 58.0 },
        { name: 'Peñón Viejo', lines: 'LA', x: 86.0, y: 61.0 },
        { name: 'Acatitla', lines: 'LA', x: 89.0, y: 63.9 },
        { name: 'Santa Marta', lines: 'LA · Cablebús L2 · Trole L10/L11', x: 91.9, y: 66.8 },
        { name: 'Los Reyes', lines: 'LA', x: 94.8, y: 70.0 },
        { name: 'La Paz', lines: 'LA', x: 94.8, y: 73.5 },

        // Línea B
        { name: 'Buenavista', lines: 'LB · Suburbano · MB1 · MB3 · MB4', x: 32.3, y: 36.4 },
        { name: 'Lagunilla', lines: 'LB', x: 44.2, y: 35.1 },
        { name: 'Tepito', lines: 'LB', x: 47.1, y: 38.0 },
        { name: 'Ricardo Flores Magón', lines: 'LB', x: 55.6, y: 42.4 },
        { name: 'Romero Rubio', lines: 'LB', x: 58.2, y: 39.5 },
        { name: 'Deportivo Oceanía', lines: 'LB', x: 64.6, y: 32.7 },
        { name: 'Bosque de Aragón', lines: 'LB', x: 67.8, y: 29.5 },
        { name: 'Villa de Aragón', lines: 'LB · MB6', x: 70.47, y: 26.6 },
        { name: 'Nezahualcóyotl', lines: 'LB', x: 70.47, y: 23.6 },
        { name: 'Impulsora', lines: 'LB', x: 70.47, y: 20.6 },
        { name: 'Río de los Remedios', lines: 'LB', x: 70.47, y: 17.7 },
        { name: 'Múzquiz', lines: 'LB', x: 70.47, y: 14.8 },
        { name: 'Ecatepec', lines: 'LB', x: 70.47, y: 11.9 },
        { name: 'Olímpica', lines: 'LB', x: 70.47, y: 8.9 },
        { name: 'Plaza Aragón', lines: 'LB', x: 70.47, y: 6.0 },
        { name: 'Ciudad Azteca', lines: 'LB · Mexibús L1/L4', x: 70.47, y: 3.3 },

        // Línea 12
        { name: 'Insurgentes Sur', lines: 'L12 · MB1', x: 24.5, y: 67.01 },
        { name: 'Hospital 20 de Noviembre', lines: 'L12', x: 28.7, y: 67.01 },
        { name: 'Parque de los Venados', lines: 'L12', x: 35.12, y: 72.13 },
        { name: 'Eje Central', lines: 'L12 · Trole L1', x: 39.7, y: 72.13 },
        { name: 'Mexicaltzingo', lines: 'L12', x: 50.0, y: 72.13 },
        { name: 'Culhuacán', lines: 'L12', x: 55.98, y: 75.1 },
        { name: 'San Andrés Tomatlán', lines: 'L12', x: 55.98, y: 77.8 },
        { name: 'Lomas Estrella', lines: 'L12', x: 58.9, y: 81.05 },
        { name: 'Calle 11', lines: 'L12', x: 62.2, y: 81.05 },
        { name: 'Periférico Oriente', lines: 'L12', x: 65.5, y: 81.05 },
        { name: 'Tezonco', lines: 'L12', x: 68.8, y: 81.05 },
        { name: 'Olivos', lines: 'L12', x: 72.1, y: 81.05 },
        { name: 'Nopalera', lines: 'L12', x: 75.4, y: 81.05 },
        { name: 'Zapotitlán', lines: 'L12', x: 78.7, y: 81.05 },
        { name: 'Tlaltenco', lines: 'L12', x: 82.1, y: 84.5 },
        { name: 'Tláhuac', lines: 'L12', x: 85.5, y: 87.9 },

        // Otros sistemas de Movilidad Integrada
        { name: 'Santa Fe (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 6.5, y: 72.0 },
        { name: 'Zinacantepec (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 4.0, y: 80.5 },
        { name: 'Vasco de Quiroga (Cablebús L3)', lines: 'Cablebús L3 · El Insurgente', x: 6.5, y: 63.5 },
        { name: 'Los Pinos / Constituyentes (Cablebús L3)', lines: 'Cablebús L3 · Metro L7', x: 14.3, y: 50.0 },
        { name: 'Cuautepec (Cablebús L1)', lines: 'Cablebús L1', x: 39.4, y: 7.2 },
        { name: 'Xochimilco (Tren Ligero)', lines: 'Tren Ligero', x: 61.9, y: 92.2 },
        { name: 'Estadio Azteca (Tren Ligero)', lines: 'Tren Ligero · Trole L12', x: 47.0, y: 87.2 },
        { name: 'Chalco (Trolebús L11)', lines: 'Trolebús L11 (en expansión)', x: 95.0, y: 81.3 },
        { name: 'Cuautitlán (Tren Suburbano)', lines: 'Tren Suburbano S1', x: 20.3, y: 6.2 },
        { name: 'Aeropuerto Int. Benito Juárez (AICM)', lines: 'MB4 · Terminal Aérea L5', x: 67.4, y: 39.2 }
    ];

    let dialog = null;
    let viewport = null;
    let stage = null;
    let img = null;
    let pinEl = null;
    let pinLabelEl = null;
    let zoomBadge = null;
    let searchInput = null;
    let modeBtn = null;

    let currentMode = 'red';
    let scale = 1;
    let minScale = 0.2;
    let maxScale = 6;
    let tx = 0;
    let ty = 0;
    let activePin = null;
    let pendingFocusStation = null;

    // Punteros activos para arrastrar (1 dedo/ratón) y pellizcar (2 dedos)
    const activePointers = new Map();
    let prevPinchDist = 0;
    let prevMidX = 0;
    let prevMidY = 0;
    let lastTapTime = 0;
    let lastTapX = 0;
    let lastTapY = 0;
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
        // Mantiene el punto exactamente sobre (px, py) sin desfase por la etiqueta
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
        if (dialog && dialog.open) {
            dialog.close();
        }
    }

    function populateStationsDatalist() {
        const list = document.getElementById('metro-stations-datalist');
        if (!list) return;
        const sorted = [...STATIONS].sort((a, b) => a.name.localeCompare(b.name, 'es'));
        list.innerHTML = sorted
            .map(s => `<option value="${s.name}">${s.lines}</option>`)
            .join('');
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
        modeBtn = document.getElementById('btn-metro-toggle-mode');

        if (!dialog || !viewport || !stage || !img) return;

        populateStationsDatalist();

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
            if (e.target === dialog) closeMetroModal();
        });

        const btnZoomIn = document.getElementById('btn-metro-zoom-in');
        const btnZoomOut = document.getElementById('btn-metro-zoom-out');
        const btnFit = document.getElementById('btn-metro-fit');
        const btnClearPin = document.getElementById('btn-metro-clear-search');

        if (btnZoomIn) btnZoomIn.addEventListener('click', () => zoomAt(1.42, undefined, undefined, true));
        if (btnZoomOut) btnZoomOut.addEventListener('click', () => zoomAt(1 / 1.42, undefined, undefined, true));
        if (btnFit) {
            btnFit.addEventListener('click', () => {
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
            });
        }
        if (modeBtn) {
            modeBtn.addEventListener('click', () => {
                setMode(currentMode === 'red' ? 'completo' : 'red', true);
            });
        }
        if (btnClearPin && searchInput) {
            btnClearPin.addEventListener('click', () => {
                searchInput.value = '';
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
                searchInput.focus();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('change', () => {
                const match = findStation(searchInput.value);
                if (match) focusStation(match);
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
            const factor = e.deltaY < 0 ? 1.40 : 1 / 1.40;
            zoomAt(factor, e.clientX, e.clientY, false);
        }, { passive: false });

        // Doble clic en escritorio (acerca 2.8x)
        viewport.addEventListener('dblclick', (e) => {
            if (scale < minScale * 2.2) {
                zoomAt(2.8, e.clientX, e.clientY, true);
            } else {
                fitToViewport(true);
            }
        });

        // Arrastrar con 1 dedo/ratón y pellizco con 2 dedos en celular
        viewport.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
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

                // Trasladar según movimiento del punto medio entre los dos dedos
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
                // Doble toque táctil en celular para acercar/ajustar
                if (wasSingleTouch && Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) < 18) {
                    const now = Date.now();
                    if (now - lastTapTime < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 36) {
                        if (scale < minScale * 2.2) {
                            zoomAt(2.8, e.clientX, e.clientY, true);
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
