/**
 * Visor Interactivo de Movilidad Integrada & Metro CDMX (Vromlix OS - localhost:8080)
 * Pan & Zoom al cursor + Buscador instantáneo de estaciones + Modo Red / Completo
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

    // Coordenadas (x%, y%) verificadas sobre mapa_mi_2025_red.webp
    const STATIONS = [
        // Línea 1
        { name: 'Observatorio', lines: 'L1 · L12 (en obra) · El Insurgente', x: 13.5, y: 56.2 },
        { name: 'Tacubaya', lines: 'L1 · L7 · L9 · MB2', x: 17.3, y: 53.5 },
        { name: 'Juanacatlán', lines: 'L1', x: 20.2, y: 50.8 },
        { name: 'Chapultepec', lines: 'L1', x: 23.3, y: 47.6 },
        { name: 'Sevilla', lines: 'L1', x: 25.2, y: 45.7 },
        { name: 'Insurgentes', lines: 'L1 · MB1', x: 27.5, y: 45.7 },
        { name: 'Cuauhtémoc', lines: 'L1 · MB3', x: 30.5, y: 45.7 },
        { name: 'Balderas', lines: 'L1 · L3 · MB3', x: 33.1, y: 45.7 },
        { name: 'Salto del Agua', lines: 'L1 · L8 · Trole L1', x: 35.8, y: 45.7 },
        { name: 'Isabel la Católica', lines: 'L1', x: 38.4, y: 45.7 },
        { name: 'Pino Suárez', lines: 'L1 · L2 · MB4', x: 41.9, y: 45.7 },
        { name: 'Merced', lines: 'L1 · MB4', x: 45.0, y: 45.7 },
        { name: 'Candelaria', lines: 'L1 · L4', x: 50.0, y: 45.6 },
        { name: 'San Lázaro', lines: 'L1 · LB · MB4 · MB5 · TAPO', x: 52.7, y: 45.6 },
        { name: 'Moctezuma', lines: 'L1 · MB4', x: 55.7, y: 45.7 },
        { name: 'Balbuena', lines: 'L1', x: 58.5, y: 45.7 },
        { name: 'Boulevard Puerto Aéreo', lines: 'L1 · Trole L4', x: 61.3, y: 45.7 },
        { name: 'Gómez Farías', lines: 'L1', x: 64.2, y: 45.7 },
        { name: 'Zaragoza', lines: 'L1', x: 67.0, y: 45.7 },
        { name: 'Pantitlán', lines: 'L1 · L5 · L9 · LA · MB4 · Trole L2', x: 70.3, y: 45.6 },

        // Línea 2
        { name: 'Cuatro Caminos', lines: 'L2', x: 11.3, y: 36.8 },
        { name: 'Panteones', lines: 'L2', x: 14.3, y: 36.8 },
        { name: 'Tacuba', lines: 'L2 · L7', x: 17.3, y: 36.8 },
        { name: 'Cuitláhuac', lines: 'L2', x: 20.3, y: 36.8 },
        { name: 'Popotla', lines: 'L2', x: 22.9, y: 36.8 },
        { name: 'Colegio Militar', lines: 'L2', x: 24.9, y: 38.6 },
        { name: 'Normal', lines: 'L2', x: 26.7, y: 40.3 },
        { name: 'San Cosme', lines: 'L2', x: 28.7, y: 40.3 },
        { name: 'Revolución', lines: 'L2 · MB1 · MB4', x: 30.8, y: 40.3 },
        { name: 'Hidalgo', lines: 'L2 · L3 · MB3 · MB4 · MB7', x: 33.1, y: 40.3 },
        { name: 'Bellas Artes', lines: 'L2 · L8 · MB4 · Trole L1', x: 35.8, y: 40.3 },
        { name: 'Allende', lines: 'L2', x: 38.5, y: 40.3 },
        { name: 'Zócalo / Tenochtitlán', lines: 'L2', x: 41.9, y: 42.1 },
        { name: 'San Antonio Abad', lines: 'L2', x: 41.9, y: 49.0 },
        { name: 'Chabacano', lines: 'L2 · L8 · L9', x: 41.9, y: 53.5 },
        { name: 'Viaducto', lines: 'L2', x: 41.9, y: 56.8 },
        { name: 'Xola', lines: 'L2 · MB2', x: 41.9, y: 59.8 },
        { name: 'Villa de Cortés', lines: 'L2 · Trole L9', x: 41.9, y: 62.6 },
        { name: 'Nativitas', lines: 'L2', x: 41.9, y: 65.5 },
        { name: 'Portales', lines: 'L2', x: 41.9, y: 68.3 },
        { name: 'Ermita', lines: 'L2 · L12 · Trole L3', x: 41.9, y: 71.1 },
        { name: 'General Anaya', lines: 'L2', x: 41.9, y: 74.1 },
        { name: 'Tasqueña', lines: 'L2 · Tren Ligero · Trole L1 · Central Sur', x: 41.9, y: 77.6 },

        // Línea 3
        { name: 'Indios Verdes', lines: 'L3 · MB1 · MB3 · MB7 · Cablebús L1 · Mexibús L4', x: 41.4, y: 21.7 },
        { name: 'Deportivo 18 de Marzo', lines: 'L3 · L6 · MB1 · MB3 · MB6', x: 42.5, y: 25.6 },
        { name: 'Potrero', lines: 'L3 · MB1', x: 39.5, y: 26.8 },
        { name: 'La Raza', lines: 'L3 · L5 · MB1 · MB3', x: 38.0, y: 30.2 },
        { name: 'Tlatelolco', lines: 'L3', x: 35.0, y: 32.8 },
        { name: 'Guerrero', lines: 'L3 · LB', x: 33.1, y: 35.1 },
        { name: 'Juárez', lines: 'L3 · MB3 · MB4', x: 33.1, y: 43.0 },
        { name: 'Niños Héroes / Poder Judicial CDMX', lines: 'L3', x: 33.1, y: 48.2 },
        { name: 'Hospital General', lines: 'L3 · MB3', x: 33.1, y: 50.8 },
        { name: 'Centro Médico', lines: 'L3 · L9 · MB3', x: 33.1, y: 53.5 },
        { name: 'Etiopía / Plaza de la Transparencia', lines: 'L3 · MB2 · MB3', x: 33.1, y: 56.9 },
        { name: 'Eugenia', lines: 'L3', x: 33.1, y: 60.4 },
        { name: 'División del Norte', lines: 'L3 · MB3', x: 33.1, y: 63.2 },
        { name: 'Zapata', lines: 'L3 · L12 · MB3', x: 30.5, y: 67.3 },
        { name: 'Coyoacán', lines: 'L3', x: 28.7, y: 69.1 },
        { name: 'Viveros / Derechos Humanos', lines: 'L3', x: 27.5, y: 71.5 },
        { name: 'Miguel Ángel de Quevedo', lines: 'L3', x: 27.5, y: 75.1 },
        { name: 'Copilco', lines: 'L3', x: 27.5, y: 78.6 },
        { name: 'Universidad', lines: 'L3', x: 27.5, y: 82.0 },

        // Línea 4
        { name: 'Martín Carrera', lines: 'L4 · L6 · MB6 · Trole L5', x: 49.9, y: 25.6 },
        { name: 'Talismán', lines: 'L4', x: 49.9, y: 27.0 },
        { name: 'Bondojito', lines: 'L4', x: 49.9, y: 29.5 },
        { name: 'Consulado', lines: 'L4 · L5', x: 49.9, y: 33.3 },
        { name: 'Canal del Norte', lines: 'L4', x: 49.9, y: 36.8 },
        { name: 'Morelos', lines: 'L4 · LB', x: 49.9, y: 40.7 },
        { name: 'Fray Servando', lines: 'L4', x: 49.9, y: 48.3 },
        { name: 'Jamaica', lines: 'L4 · L9', x: 49.9, y: 53.5 },
        { name: 'Santa Anita', lines: 'L4 · L8', x: 49.9, y: 56.5 },

        // Línea 5
        { name: 'Politécnico', lines: 'L5 · Trole L8', x: 36.5, y: 22.8 },
        { name: 'Instituto del Petróleo', lines: 'L5 · L6 · Trole L1', x: 36.5, y: 25.6 },
        { name: 'Autobuses del Norte', lines: 'L5 · Trole L1 · Central Norte', x: 36.5, y: 28.0 },
        { name: 'Misterios', lines: 'L5', x: 41.7, y: 31.8 },
        { name: 'Valle Gómez', lines: 'L5', x: 45.7, y: 31.8 },
        { name: 'Eduardo Molina', lines: 'L5', x: 53.5, y: 33.3 },
        { name: 'Aragón', lines: 'L5', x: 56.5, y: 33.3 },
        { name: 'Oceanía', lines: 'L5 · LB', x: 60.9, y: 36.4 },
        { name: 'Terminal Aérea', lines: 'L5 · MB4 · AICM T1', x: 63.6, y: 39.2 },
        { name: 'Hangares', lines: 'L5', x: 66.9, y: 42.5 },

        // Línea 6
        { name: 'El Rosario', lines: 'L6 · L7 · MB6 · Trole L4/L6', x: 17.3, y: 25.6 },
        { name: 'Tezozómoc', lines: 'L6', x: 20.1, y: 25.6 },
        { name: 'UAM-Azcapotzalco', lines: 'L6', x: 23.0, y: 25.6 },
        { name: 'Ferrería / Arena Ciudad de México', lines: 'L6 · Suburbano Fortuna', x: 25.9, y: 25.6 },
        { name: 'Norte 45', lines: 'L6', x: 29.2, y: 25.6 },
        { name: 'Vallejo', lines: 'L6', x: 32.6, y: 25.6 },
        { name: 'Lindavista', lines: 'L6', x: 40.1, y: 25.6 },
        { name: 'La Villa-Basílica', lines: 'L6 · MB6 · MB7', x: 46.2, y: 25.6 },

        // Línea 7
        { name: 'Aquiles Serdán', lines: 'L7', x: 17.3, y: 27.6 },
        { name: 'Camarones', lines: 'L7', x: 17.3, y: 30.8 },
        { name: 'Refinería', lines: 'L7', x: 17.3, y: 33.7 },
        { name: 'San Joaquín', lines: 'L7', x: 17.3, y: 40.3 },
        { name: 'Polanco', lines: 'L7', x: 17.3, y: 43.3 },
        { name: 'Auditorio', lines: 'L7 · MB7', x: 17.3, y: 46.7 },
        { name: 'Constituyentes', lines: 'L7 · Cablebús L3 (Los Pinos)', x: 17.3, y: 50.0 },
        { name: 'San Pedro de los Pinos', lines: 'L7', x: 20.2, y: 56.8 },
        { name: 'San Antonio', lines: 'L7', x: 20.2, y: 60.0 },
        { name: 'Mixcoac', lines: 'L7 · L12 · Trole L3', x: 20.2, y: 63.3 },
        { name: 'Barranca del Muerto', lines: 'L7', x: 20.2, y: 67.2 },

        // Línea 8
        { name: 'Garibaldi / Lagunilla', lines: 'L8 · LB · Trole L1', x: 35.8, y: 35.1 },
        { name: 'San Juan de Letrán', lines: 'L8 · Trole L1', x: 35.8, y: 43.0 },
        { name: 'Doctores', lines: 'L8', x: 35.8, y: 48.3 },
        { name: 'Obrera', lines: 'L8 · Trole L2', x: 38.6, y: 51.0 },
        { name: 'La Viga', lines: 'L8', x: 45.3, y: 56.5 },
        { name: 'Coyuya', lines: 'L8 · MB2', x: 52.7, y: 56.5 },
        { name: 'Iztacalco', lines: 'L8', x: 55.5, y: 59.2 },
        { name: 'Apatlaco', lines: 'L8', x: 55.5, y: 61.6 },
        { name: 'Aculco', lines: 'L8', x: 55.5, y: 64.0 },
        { name: 'Escuadrón 201', lines: 'L8 · MB5', x: 55.5, y: 66.3 },
        { name: 'Atlalilco', lines: 'L8 · L12', x: 55.5, y: 69.5 },
        { name: 'Iztapalapa', lines: 'L8', x: 58.5, y: 69.5 },
        { name: 'Cerro de la Estrella', lines: 'L8', x: 61.5, y: 69.5 },
        { name: 'UAM-I', lines: 'L8', x: 64.5, y: 69.5 },
        { name: 'Constitución de 1917', lines: 'L8 · Cablebús L2 · Trole L10', x: 67.8, y: 69.5 },

        // Línea 9
        { name: 'Patriotismo', lines: 'L9 · MB2', x: 23.3, y: 53.5 },
        { name: 'Chilpancingo', lines: 'L9 · MB1', x: 28.9, y: 53.5 },
        { name: 'Lázaro Cárdenas', lines: 'L9 · Trole L1', x: 38.1, y: 53.5 },
        { name: 'Mixiuhca', lines: 'L9', x: 53.5, y: 53.5 },
        { name: 'Velódromo', lines: 'L9', x: 59.4, y: 53.5 },
        { name: 'Ciudad Deportiva', lines: 'L9', x: 63.6, y: 51.6 },
        { name: 'Puebla', lines: 'L9', x: 67.0, y: 48.6 },

        // Línea A
        { name: 'Agrícola Oriental', lines: 'LA', x: 73.8, y: 49.0 },
        { name: 'Canal de San Juan', lines: 'LA · MB2', x: 76.8, y: 51.9 },
        { name: 'Tepalcates', lines: 'LA · MB2', x: 79.8, y: 54.8 },
        { name: 'Guelatao', lines: 'LA', x: 83.0, y: 58.0 },
        { name: 'Peñón Viejo', lines: 'LA', x: 86.0, y: 61.0 },
        { name: 'Acatitla', lines: 'LA', x: 88.8, y: 63.8 },
        { name: 'Santa Marta', lines: 'LA · Cablebús L2 · Trole L10/L11', x: 91.7, y: 66.6 },
        { name: 'Los Reyes', lines: 'LA', x: 94.6, y: 69.8 },
        { name: 'La Paz', lines: 'LA', x: 94.6, y: 73.2 },

        // Línea B
        { name: 'Buenavista', lines: 'LB · Suburbano · MB1 · MB3 · MB4', x: 31.7, y: 36.2 },
        { name: 'Lagunilla', lines: 'LB', x: 44.0, y: 35.1 },
        { name: 'Tepito', lines: 'LB', x: 47.0, y: 37.8 },
        { name: 'Ricardo Flores Magón', lines: 'LB', x: 55.2, y: 42.5 },
        { name: 'Romero Rubio', lines: 'LB', x: 57.8, y: 39.6 },
        { name: 'Deportivo Oceanía', lines: 'LB', x: 64.6, y: 32.7 },
        { name: 'Bosque de Aragón', lines: 'LB', x: 67.8, y: 29.5 },
        { name: 'Villa de Aragón', lines: 'LB · MB6', x: 70.6, y: 26.6 },
        { name: 'Nezahualcóyotl', lines: 'LB', x: 70.6, y: 23.6 },
        { name: 'Impulsora', lines: 'LB', x: 70.6, y: 20.6 },
        { name: 'Río de los Remedios', lines: 'LB', x: 70.6, y: 17.7 },
        { name: 'Múzquiz', lines: 'LB', x: 70.6, y: 14.8 },
        { name: 'Ecatepec', lines: 'LB', x: 70.6, y: 11.9 },
        { name: 'Olímpica', lines: 'LB', x: 70.6, y: 8.9 },
        { name: 'Plaza Aragón', lines: 'LB', x: 70.6, y: 6.0 },
        { name: 'Ciudad Azteca', lines: 'LB · Mexibús L1/L4', x: 70.6, y: 3.3 },

        // Línea 12
        { name: 'Insurgentes Sur', lines: 'L12 · MB1', x: 24.5, y: 63.3 },
        { name: 'Hospital 20 de Noviembre', lines: 'L12', x: 28.7, y: 63.3 },
        { name: 'Parque de los Venados', lines: 'L12', x: 33.1, y: 69.5 },
        { name: 'Eje Central', lines: 'L12 · Trole L1', x: 38.0, y: 69.5 },
        { name: 'Mexicaltzingo', lines: 'L12', x: 47.8, y: 69.5 },
        { name: 'Culhuacán', lines: 'L12', x: 55.5, y: 72.3 },
        { name: 'San Andrés Tomatlán', lines: 'L12', x: 55.5, y: 74.8 },
        { name: 'Lomas Estrella', lines: 'L12', x: 58.0, y: 77.6 },
        { name: 'Calle 11', lines: 'L12', x: 61.3, y: 77.6 },
        { name: 'Periférico Oriente', lines: 'L12', x: 64.6, y: 77.6 },
        { name: 'Tezonco', lines: 'L12', x: 67.8, y: 77.6 },
        { name: 'Olivos', lines: 'L12', x: 71.1, y: 77.6 },
        { name: 'Nopalera', lines: 'L12', x: 74.3, y: 77.6 },
        { name: 'Zapotitlán', lines: 'L12', x: 77.6, y: 77.6 },
        { name: 'Tlaltenco', lines: 'L12', x: 81.1, y: 81.1 },
        { name: 'Tláhuac', lines: 'L12', x: 84.7, y: 84.7 },

        // Otros sistemas de Movilidad Integrada
        { name: 'Santa Fe (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 6.5, y: 70.3 },
        { name: 'Zinacantepec (El Insurgente)', lines: 'Tren Interurbano El Insurgente', x: 4.0, y: 79.3 },
        { name: 'Vasco de Quiroga (Cablebús L3)', lines: 'Cablebús L3 · El Insurgente', x: 6.5, y: 62.6 },
        { name: 'Los Pinos / Constituyentes (Cablebús L3)', lines: 'Cablebús L3 · Metro L7', x: 14.2, y: 50.0 },
        { name: 'Cuautepec (Cablebús L1)', lines: 'Cablebús L1', x: 39.4, y: 7.2 },
        { name: 'Xochimilco (Tren Ligero)', lines: 'Tren Ligero', x: 61.9, y: 91.5 },
        { name: 'Estadio Azteca (Tren Ligero)', lines: 'Tren Ligero · Trole L12', x: 46.8, y: 86.4 },
        { name: 'Chalco (Trolebús L11)', lines: 'Trolebús L11 (en expansión)', x: 95.0, y: 81.3 },
        { name: 'Cuautitlán (Tren Suburbano)', lines: 'Tren Suburbano S1', x: 20.2, y: 6.2 },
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
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let startTx = 0;
    let startTy = 0;
    let activePin = null;

    function normalizeText(str) {
        return (str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    function applyTransform(animate) {
        if (!stage) return;
        stage.style.transition = animate ? 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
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
        pinEl.style.transform = `translate(-50%, -50%) scale(${Math.max(0.45, Math.min(1.6, 1 / scale))})`;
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
            const margin = Math.min(160, vw * 0.25);
            tx = Math.min(margin, Math.max(vw - sw - margin, tx));
        }

        if (sh <= vh) {
            ty = (vh - sh) / 2;
        } else {
            const margin = Math.min(160, vh * 0.25);
            ty = Math.min(margin, Math.max(vh - sh - margin, ty));
        }
    }

    function fitToViewport(animate) {
        if (!viewport) return;
        const asset = ASSETS[currentMode];
        const vw = viewport.clientWidth || 900;
        const vh = viewport.clientHeight || 650;
        minScale = Math.min((vw - 24) / asset.width, (vh - 24) / asset.height);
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
            setMode('red', false);
        }
        activePin = station;
        if (pinLabelEl) {
            pinLabelEl.innerHTML = `<strong>${station.name}</strong><span>${station.lines}</span>`;
        }
        const asset = ASSETS.red;
        const vw = viewport.clientWidth || 900;
        const vh = viewport.clientHeight || 650;
        const targetScale = Math.max(scale, Math.min(2.2, Math.max(1.15, minScale * 2.8)));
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
        if (img) {
            img.src = asset.src;
            img.width = asset.width;
            img.height = asset.height;
        }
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
            } else if (searchInput) {
                searchInput.focus();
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

        const openBtn = document.getElementById('btn-open-metro-map');
        if (openBtn) openBtn.addEventListener('click', () => openMetroModal());

        const closeBtn = document.getElementById('btn-close-metro-map');
        if (closeBtn) closeBtn.addEventListener('click', closeMetroModal);

        // Light dismiss al hacer clic en el fondo oscuro fuera del diálogo
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) closeMetroModal();
        });

        // Controles de zoom
        const btnZoomIn = document.getElementById('btn-metro-zoom-in');
        const btnZoomOut = document.getElementById('btn-metro-zoom-out');
        const btnFit = document.getElementById('btn-metro-fit');
        const btnClearPin = document.getElementById('btn-metro-clear-search');

        if (btnZoomIn) btnZoomIn.addEventListener('click', () => zoomAt(1.35, undefined, undefined, true));
        if (btnZoomOut) btnZoomOut.addEventListener('click', () => zoomAt(1 / 1.35, undefined, undefined, true));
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

        // Buscador de estaciones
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
                    }
                }
            });
        }

        // Botones rápidos de transbordos clave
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

        // Zoom suave al cursor con rueda del ratón
        viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.24 : 1 / 1.24;
            zoomAt(factor, e.clientX, e.clientY, false);
        }, { passive: false });

        // Doble clic para acercar/alejar rápido
        viewport.addEventListener('dblclick', (e) => {
            if (scale < minScale * 1.9) {
                zoomAt(2.2, e.clientX, e.clientY, true);
            } else {
                fitToViewport(true);
            }
        });

        // Arrastrar (Pan)
        viewport.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            dragging = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            startTx = tx;
            startTy = ty;
            viewport.classList.add('is-dragging');
            viewport.setPointerCapture(e.pointerId);
        });

        viewport.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            tx = startTx + (e.clientX - dragStartX);
            ty = startTy + (e.clientY - dragStartY);
            clampTranslation();
            applyTransform(false);
        });

        const stopDrag = (e) => {
            if (!dragging) return;
            dragging = false;
            viewport.classList.remove('is-dragging');
            try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        viewport.addEventListener('pointerup', stopDrag);
        viewport.addEventListener('pointercancel', stopDrag);

        // Atajo global Alt + M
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
            if (dialog.open) fitToViewport(false);
        });

        // Apertura directa por URL (?metro=1 o #metro)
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
