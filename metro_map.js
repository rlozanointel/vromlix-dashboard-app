/**
 * Visor Interactivo de Movilidad Integrada & Metro CDMX (Vromlix OS)
 * Lienzo optimizado para GPU móvil + Pellizco táctil + Rutas frecuentes + Estación Casa
 */
(function () {
    'use strict';

    const STORAGE_HOME_KEY = 'vromlix_metro_home_station';
    const STORAGE_RECENTS_KEY = 'vromlix_metro_recent_routes';
    const DEFAULT_HOME_STATION = 'Culhuacán';
    const DEFAULT_RECENTS = [
        { from: 'Culhuacán', to: 'Pantitlán' },
        { from: 'Culhuacán', to: 'Zócalo / Tenochtitlán' }
    ];

    const ASSETS = {
        red: {
            src: './assets/metro/mapa_mi_2025_red.webp',
            width: 900,
            height: 900,
            label: 'Solo Red'
        },
        completo: {
            src: './assets/metro/mapa_mi_2025_completo.jpg',
            width: 900,
            height: 1200,
            label: 'Poster Completo + Horarios'
        }
    };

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

    const STATION_MAP = Object.create(null);
    for (const st of STATIONS) STATION_MAP[st.name] = st;

    let dialog = null;
    let viewport = null;
    let stage = null;
    let img = null;
    let routeSvg = null;
    let pinEl = null;
    let pinLabelEl = null;
    let zoomBadge = null;
    let searchInput = null;
    let searchResults = null;
    let modeBtn = null;

    let routeToggleBtn = null;
    let routePanel = null;
    let originInput = null;
    let destInput = null;
    let originResults = null;
    let destResults = null;
    let setHomeBtn = null;
    let routeRecents = null;
    let routeSummary = null;
    let routeTabs = null;
    let routeSteps = null;
    let routeNote = null;

    let currentMode = 'red';
    let scale = 1;
    let minScale = 0.4;
    let maxScale = 8;
    let tx = 0;
    let ty = 0;
    let activePin = null;
    let pendingFocusStation = null;

    let activeRoutes = [];
    let selectedRouteIdx = 0;
    let activeOrigin = '';
    let activeDest = '';
    let routeStepsCollapsed = false;
    let routeAutoFramed = false;
    let routeFrameTimer = null;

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

    function getHomeStation() {
        try {
            const saved = localStorage.getItem(STORAGE_HOME_KEY);
            if (saved && STATION_MAP[saved]) return saved;
        } catch (_) {}
        return DEFAULT_HOME_STATION;
    }

    function setHomeStation(name) {
        if (!name || !STATION_MAP[name]) return;
        try { localStorage.setItem(STORAGE_HOME_KEY, name); } catch (_) {}
        if (setHomeBtn) {
            setHomeBtn.title = `Estación Casa guardada: ${name}`;
            setHomeBtn.textContent = '✓🏠';
            setTimeout(() => { setHomeBtn.textContent = '🏠'; }, 1200);
        }
    }

    function getRecentRoutes() {
        try {
            const raw = localStorage.getItem(STORAGE_RECENTS_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length) {
                    return parsed.filter(r => r && STATION_MAP[r.from] && STATION_MAP[r.to] && r.from !== r.to).slice(0, 4);
                }
            }
        } catch (_) {}
        return DEFAULT_RECENTS;
    }

    function saveRecentRoute(from, to) {
        if (!from || !to || from === to) return;
        const current = getRecentRoutes().filter(r => !(r.from === from && r.to === to));
        const updated = [{ from, to }, ...current].slice(0, 4);
        try { localStorage.setItem(STORAGE_RECENTS_KEY, JSON.stringify(updated)); } catch (_) {}
    }

    function renderRecentRoutes() {
        if (!routeRecents) return;
        if (activeRoutes.length) {
            routeRecents.classList.add('hidden');
            return;
        }
        const recents = getRecentRoutes();
        if (!recents.length) {
            routeRecents.classList.add('hidden');
            return;
        }
        routeRecents.innerHTML = '<span class="metro-recent-label">Frecuentes:</span>' + recents
            .map((r, i) => `<button type="button" class="metro-recent-pill" data-rec="${i}">${r.from} → ${r.to}</button>`)
            .join('');
        routeRecents.querySelectorAll('.metro-recent-pill').forEach((btn, i) => {
            btn.addEventListener('click', () => {
                const chosen = recents[i];
                if (!chosen) return;
                activeOrigin = chosen.from;
                activeDest = chosen.to;
                if (originInput) originInput.value = activeOrigin;
                if (destInput) destInput.value = activeDest;
                tryComputeRoute();
            });
        });
        routeRecents.classList.remove('hidden');
    }

    function applyTransform(animate) {
        if (!stage) return;
        stage.style.transition = animate ? 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
        stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
        if (zoomBadge) {
            const pct = Math.round((scale / (minScale || 1)) * 100);
            zoomBadge.textContent = `${pct}%`;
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
        pinEl.style.transform = `scale(${Math.max(0.28, Math.min(1.3, 0.85 / scale))})`;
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
            const margin = Math.min(120, vw * 0.22);
            tx = Math.min(margin, Math.max(vw - sw - margin, tx));
        }

        if (sh <= vh) {
            ty = (vh - sh) / 2;
        } else {
            const margin = Math.min(120, vh * 0.22);
            ty = Math.min(margin, Math.max(vh - sh - margin, ty));
        }
    }

    function fitToViewport(animate) {
        if (!viewport) return;
        const asset = ASSETS[currentMode];
        const vw = viewport.clientWidth || window.innerWidth || 900;
        const vh = viewport.clientHeight || window.innerHeight * 0.72 || 600;
        minScale = Math.min((vw - 12) / asset.width, (vh - 12) / asset.height);
        scale = minScale;
        tx = (vw - asset.width * scale) / 2;
        ty = (vh - asset.height * scale) / 2;
        applyTransform(animate);
    }

    function zoomAt(factor, clientX, clientY, animate) {
        if (!viewport) return;
        routeAutoFramed = false;
        const rect = viewport.getBoundingClientRect();
        const cx = clientX !== undefined ? clientX - rect.left : rect.width / 2;
        const cy = clientY !== undefined ? clientY - rect.top : rect.height / 2;

        const prevScale = scale;
        const nextScale = Math.min(maxScale, Math.max(minScale * 0.95, scale * factor));
        if (Math.abs(nextScale - prevScale) < 0.0001) return;

        const imgX = (cx - tx) / prevScale;
        const imgY = (cy - ty) / prevScale;

        scale = nextScale;
        tx = cx - imgX * scale;
        ty = cy - imgY * scale;
        clampTranslation();
        applyTransform(animate);
    }

    function focusStation(station, keepRouteOverlay) {
        if (!station || !viewport) return;
        hideAllDropdowns();
        if (currentMode !== 'red') {
            pendingFocusStation = station;
            setMode('red', false);
            return;
        }
        routeAutoFramed = false;
        activePin = station;
        if (pinLabelEl) {
            pinLabelEl.innerHTML = `<strong>${station.name}</strong><span>${station.lines}</span>`;
        }
        if (!keepRouteOverlay && routeSvg && !activeRoutes.length) {
            routeSvg.classList.add('hidden');
        }
        const asset = ASSETS.red;
        const vw = viewport.clientWidth || window.innerWidth || 900;
        const vh = Math.max(260, viewport.clientHeight || window.innerHeight * 0.65 || 550);
        minScale = Math.min((vw - 12) / asset.width, (vh - 12) / asset.height);
        const targetScale = Math.max(scale, Math.min(4.2, Math.max(2.6, minScale * 3.2)));
        scale = targetScale;

        const px = (station.x / 100) * asset.width;
        const py = (station.y / 100) * asset.height;
        tx = vw / 2 - px * scale;
        ty = vh / 2 - py * scale;
        clampTranslation();
        applyTransform(true);
    }

    function findStation(query, list = STATIONS) {
        const q = normalizeText(query);
        if (!q) return null;
        return (
            list.find(s => normalizeText(s.name) === q) ||
            list.find(s => normalizeText(s.name).startsWith(q)) ||
            list.find(s => normalizeText(s.name).includes(q))
        );
    }

    function getMatchingStations(query, list = STATIONS) {
        const q = normalizeText(query);
        if (!q) return [];
        const starts = [];
        const contains = [];
        for (const s of list) {
            const n = normalizeText(s.name);
            if (n.startsWith(q)) starts.push(s);
            else if (n.includes(q)) contains.push(s);
        }
        return starts.concat(contains).slice(0, 6);
    }

    function hideDropdown(box) {
        if (box) {
            box.classList.add('hidden');
            box.innerHTML = '';
        }
    }

    function hideAllDropdowns() {
        hideDropdown(searchResults);
        hideDropdown(originResults);
        hideDropdown(destResults);
    }

    function renderDropdown(box, inputEl, query, stationList, onPick) {
        if (!box) return;
        const matches = getMatchingStations(query, stationList);
        if (!matches.length) {
            hideDropdown(box);
            return;
        }
        box.innerHTML = matches
            .map((s, idx) => `<button type="button" class="metro-search-option" role="option" data-idx="${idx}"><strong>${s.name}</strong><span>${s.lines}</span></button>`)
            .join('');
        box.querySelectorAll('.metro-search-option').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                const chosen = matches[idx];
                if (inputEl) {
                    inputEl.value = chosen.name;
                    inputEl.blur();
                }
                hideDropdown(box);
                onPick(chosen);
            });
        });
        box.classList.remove('hidden');
    }

    function getExternalNote(destName) {
        const st = STATION_MAP[destName];
        if (!st) return '';
        const parts = st.lines
            .split('·')
            .map(p => p.trim())
            .filter(p => p && !/^Línea\s+/i.test(p) && !/^L(\d+|A|B)$/i.test(p));
        return parts.length ? `Conexión externa en ${destName} (otro pasaje): ${parts.join(' · ')}` : '';
    }

    function frameRouteViewport(allPoints, animate) {
        if (!allPoints.length || !viewport) return;
        const minX = Math.min(...allPoints.map(p => p.x));
        const maxX = Math.max(...allPoints.map(p => p.x));
        const minY = Math.min(...allPoints.map(p => p.y));
        const maxY = Math.max(...allPoints.map(p => p.y));
        const asset = ASSETS.red;
        const vw = viewport.clientWidth || 900;
        const vh = viewport.clientHeight || 520;
        if (vw < 100 || vh < 100) return;

        const pad = 8;
        const boxW = Math.max(18, (maxX - minX) + pad * 2) * asset.width / 100;
        const boxH = Math.max(18, (maxY - minY) + pad * 2) * asset.height / 100;
        minScale = Math.min((vw - 12) / asset.width, (vh - 12) / asset.height);
        scale = Math.max(minScale, Math.min(3.4, Math.min(vw / boxW, vh / boxH)));
        const cx = ((minX + maxX) / 2) * asset.width / 100;
        const cy = ((minY + maxY) / 2) * asset.height / 100;
        tx = vw / 2 - cx * scale;
        ty = vh / 2 - cy * scale;
        clampTranslation();
        applyTransform(animate);
    }

    function drawRouteOnMap(route, animate = true) {
        if (!routeSvg) return;
        if (!route || currentMode !== 'red') {
            routeSvg.classList.add('hidden');
            routeSvg.innerHTML = '';
            return;
        }

        const svgParts = [];
        const allPoints = [];

        for (const leg of route.legs) {
            const pts = leg.stations
                .map(name => STATION_MAP[name])
                .filter(Boolean);
            if (pts.length < 2) continue;
            pts.forEach(p => allPoints.push(p));
            const polyStr = pts.map(p => `${p.x},${p.y}`).join(' ');
            svgParts.push(`<polyline points="${polyStr}" fill="none" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>`);
            svgParts.push(`<polyline points="${polyStr}" fill="none" stroke="${leg.color}" stroke-width="0.78" stroke-linecap="round" stroke-linejoin="round"/>`);
        }

        const firstLeg = route.legs[0];
        const lastLeg = route.legs[route.legs.length - 1];
        const startPt = STATION_MAP[firstLeg.from];
        const endPt = STATION_MAP[lastLeg.to];

        for (let i = 1; i < route.legs.length; i++) {
            const tr = route.legs[i].transferBefore;
            const trPt = tr ? STATION_MAP[tr.station] : null;
            if (trPt) {
                svgParts.push(`<circle cx="${trPt.x}" cy="${trPt.y}" r="1.15" fill="#fbbf24" stroke="#0b0f19" stroke-width="0.45"/>`);
            }
        }
        if (startPt) {
            svgParts.push(`<circle cx="${startPt.x}" cy="${startPt.y}" r="1.35" fill="#22c55e" stroke="#ffffff" stroke-width="0.45"/>`);
        }
        if (endPt) {
            svgParts.push(`<circle cx="${endPt.x}" cy="${endPt.y}" r="1.45" fill="#ef4444" stroke="#ffffff" stroke-width="0.45"/>`);
        }

        routeSvg.innerHTML = svgParts.join('');
        routeSvg.classList.remove('hidden');
        routeAutoFramed = true;

        frameRouteViewport(allPoints, animate);
        // Re-encuadrar tras cerrarse el teclado virtual en celular o asentarse el layout
        if (routeFrameTimer) clearTimeout(routeFrameTimer);
        routeFrameTimer = setTimeout(() => {
            if (dialog && dialog.open && routeAutoFramed && currentMode === 'red') {
                frameRouteViewport(allPoints, false);
            }
        }, 260);
    }

    function escapeAttr(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    }

    function renderSelectedRoute() {
        const route = activeRoutes[selectedRouteIdx];
        if (!route || !routeSummary || !routeTabs || !routeSteps) return;

        routeTabs.innerHTML = activeRoutes.map((r, i) => `
            <button type="button" class="metro-route-tab ${i === selectedRouteIdx ? 'active' : ''}" data-ridx="${i}">
                ${r.tag} · ~${r.totalMinutes} min · ${r.transfersCount} transb.
            </button>
        `).join('') + `<span class="metro-route-fare-pill">$5 · 1 pago</span><button type="button" id="btn-metro-steps-toggle" class="metro-route-steps-toggle">${routeStepsCollapsed ? '▾ Ver pasos' : '▴ Ocultar pasos'}</button>`;

        routeTabs.querySelectorAll('.metro-route-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedRouteIdx = Number(btn.getAttribute('data-ridx')) || 0;
                renderSelectedRoute();
            });
        });

        const stepsToggleBtn = document.getElementById('btn-metro-steps-toggle');
        if (stepsToggleBtn) {
            stepsToggleBtn.addEventListener('click', () => {
                routeStepsCollapsed = !routeStepsCollapsed;
                routeSummary.classList.toggle('is-collapsed', routeStepsCollapsed);
                stepsToggleBtn.textContent = routeStepsCollapsed ? '▾ Ver pasos' : '▴ Ocultar pasos';
                requestAnimationFrame(() => drawRouteOnMap(route, true));
            });
        }

        const stepsHtml = [];
        for (const leg of route.legs) {
            if (leg.transferBefore) {
                const tr = leg.transferBefore;
                const badgeCls = tr.isLong ? 'is-long' : (tr.isFast ? 'is-fast' : '');
                const label = tr.isLong
                    ? `⚠️ Transbordo largo en ${tr.station} (~${tr.walkMinutes} min)`
                    : (tr.isFast
                        ? `⚡ Transbordo rápido en ${tr.station} (~${tr.walkMinutes} min)`
                        : `🔁 Transborda en ${tr.station} (~${tr.walkMinutes} min)`);
                stepsHtml.push(`<div class="metro-route-step"><button type="button" class="metro-transfer-tag metro-transfer-btn ${badgeCls}" data-focus-station="${escapeAttr(tr.station)}" title="Ver ${escapeAttr(tr.station)} en el mapa">${label}</button></div>`);
            }
            const darkText = leg.line === '5' ? 'dark-text' : '';
            stepsHtml.push(`
                <div class="metro-route-step">
                    <span class="metro-line-badge ${darkText}" style="background:${leg.color}">L${leg.line}</span>
                    <span><button type="button" class="metro-station-link" data-focus-station="${escapeAttr(leg.from)}">${leg.from}</button> → dir. <strong>${leg.direction}</strong> hasta <button type="button" class="metro-station-link" data-focus-station="${escapeAttr(leg.to)}">${leg.to}</button> <em>(${leg.stops} est. · ~${leg.minutes} min)</em></span>
                </div>
            `);
        }
        routeSteps.innerHTML = stepsHtml.join('');

        // Tocar cualquier estación o transbordo en la ruta centra y acerca el mapa en ese punto
        routeSteps.querySelectorAll('[data-focus-station]').forEach(btn => {
            btn.addEventListener('click', () => {
                const stName = btn.getAttribute('data-focus-station');
                const st = STATION_MAP[stName];
                if (st) focusStation(st, true);
            });
        });

        const note = getExternalNote(activeDest);
        if (routeNote) {
            if (note) {
                routeNote.textContent = note;
                routeNote.classList.remove('hidden');
            } else {
                routeNote.classList.add('hidden');
            }
        }

        routeSummary.classList.toggle('is-collapsed', routeStepsCollapsed);
        routeSummary.classList.remove('hidden');
        if (routeRecents) routeRecents.classList.add('hidden');
        if (currentMode !== 'red') {
            setMode('red', false);
        }
        activePin = null;
        if (pinEl) pinEl.classList.add('hidden');
        requestAnimationFrame(() => drawRouteOnMap(route, true));
    }

    function tryComputeRoute() {
        if (!window.VromlixMetroRouter || !activeOrigin || !activeDest || activeOrigin === activeDest) {
            return;
        }
        const routes = window.VromlixMetroRouter.findRoutes(activeOrigin, activeDest);
        if (!routes.length) return;
        saveRecentRoute(activeOrigin, activeDest);
        activeRoutes = routes;
        selectedRouteIdx = 0;
        renderSelectedRoute();
    }

    function clearRoute(keepHomeOrigin = false) {
        activeRoutes = [];
        routeAutoFramed = false;
        activeDest = '';
        if (keepHomeOrigin) {
            activeOrigin = getHomeStation();
            if (originInput) originInput.value = activeOrigin;
        } else {
            activeOrigin = '';
            if (originInput) originInput.value = '';
        }
        if (destInput) destInput.value = '';
        if (routeSummary) routeSummary.classList.add('hidden');
        if (routeSvg) {
            routeSvg.classList.add('hidden');
            routeSvg.innerHTML = '';
        }
        activePin = null;
        if (pinEl) pinEl.classList.add('hidden');
        hideAllDropdowns();
        renderRecentRoutes();
        fitToViewport(true);
    }

    function toggleRoutePanel(forceState) {
        if (!routePanel || !routeToggleBtn) return;
        const show = forceState !== undefined ? forceState : routePanel.classList.contains('hidden');
        routePanel.classList.toggle('hidden', !show);
        routeToggleBtn.classList.toggle('active', show);
        if (dialog) dialog.classList.toggle('is-route-mode', show);
        if (!show) {
            routeStepsCollapsed = false;
            clearRoute(false);
        } else {
            if (!activeOrigin) {
                activeOrigin = getHomeStation();
                if (originInput) originInput.value = activeOrigin;
            }
            renderRecentRoutes();
            if (destInput && !activeDest) {
                setTimeout(() => destInput.focus(), 60);
            }
        }
        requestAnimationFrame(() => {
            if (activeRoutes.length && show) {
                drawRouteOnMap(activeRoutes[selectedRouteIdx], false);
            } else {
                fitToViewport(false);
            }
        });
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
            if (routeSvg) routeSvg.classList.add('hidden');
        } else if (activeRoutes.length && routePanel && !routePanel.classList.contains('hidden')) {
            drawRouteOnMap(activeRoutes[selectedRouteIdx], false);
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
        hideAllDropdowns();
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
        hideAllDropdowns();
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
        routeSvg = document.getElementById('metro-route-svg');
        pinEl = document.getElementById('metro-station-pin');
        pinLabelEl = document.getElementById('metro-station-pin-label');
        zoomBadge = document.getElementById('metro-zoom-badge');
        searchInput = document.getElementById('metro-station-search');
        searchResults = document.getElementById('metro-search-results');
        modeBtn = document.getElementById('btn-metro-toggle-mode');

        routeToggleBtn = document.getElementById('btn-metro-route-toggle');
        routePanel = document.getElementById('metro-route-panel');
        originInput = document.getElementById('metro-route-origin');
        destInput = document.getElementById('metro-route-dest');
        originResults = document.getElementById('metro-origin-results');
        destResults = document.getElementById('metro-dest-results');
        setHomeBtn = document.getElementById('btn-metro-set-home');
        routeRecents = document.getElementById('metro-route-recents');
        routeSummary = document.getElementById('metro-route-summary');
        routeTabs = document.getElementById('metro-route-tabs');
        routeSteps = document.getElementById('metro-route-steps');
        routeNote = document.getElementById('metro-route-note');

        if (!dialog || !viewport || !stage || !img) return;

        const metroOnlyStations = window.VromlixMetroRouter
            ? STATIONS.filter(s => window.VromlixMetroRouter.hasStation(s.name))
            : STATIONS;

        img.addEventListener('load', () => {
            if (!dialog.open) return;
            if (pendingFocusStation) {
                const target = pendingFocusStation;
                pendingFocusStation = null;
                focusStation(target);
            } else if (activeRoutes.length && routePanel && !routePanel.classList.contains('hidden')) {
                drawRouteOnMap(activeRoutes[selectedRouteIdx], false);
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
            if (!e.target.closest('.metro-search-box')) {
                hideAllDropdowns();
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
                hideAllDropdowns();
                routeAutoFramed = false;
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
            });
        }
        if (modeBtn) {
            modeBtn.addEventListener('click', () => {
                hideAllDropdowns();
                setMode(currentMode === 'red' ? 'completo' : 'red', true);
            });
        }
        if (btnClearPin && searchInput) {
            btnClearPin.addEventListener('click', () => {
                searchInput.value = '';
                hideAllDropdowns();
                activePin = null;
                if (pinEl) pinEl.classList.add('hidden');
                fitToViewport(true);
                searchInput.focus();
            });
        }

        if (routeToggleBtn) {
            routeToggleBtn.addEventListener('click', () => toggleRoutePanel());
        }
        if (setHomeBtn) {
            setHomeBtn.title = `Guardar estación actual como Casa (actual: ${getHomeStation()})`;
            setHomeBtn.addEventListener('click', () => {
                const candidate = activeOrigin || (originInput ? findStation(originInput.value, metroOnlyStations)?.name : '');
                if (candidate) {
                    setHomeStation(candidate);
                }
            });
        }
        const btnSwap = document.getElementById('btn-metro-route-swap');
        if (btnSwap) {
            btnSwap.addEventListener('click', () => {
                const tmp = activeOrigin;
                activeOrigin = activeDest;
                activeDest = tmp;
                if (originInput) originInput.value = activeOrigin;
                if (destInput) destInput.value = activeDest;
                tryComputeRoute();
            });
        }
        const btnRouteClear = document.getElementById('btn-metro-route-clear');
        if (btnRouteClear) btnRouteClear.addEventListener('click', () => clearRoute(true));

        function bindRouteField(inputEl, resultsEl, isOrigin) {
            if (!inputEl) return;
            inputEl.addEventListener('input', () => {
                renderDropdown(resultsEl, inputEl, inputEl.value, metroOnlyStations, (chosen) => {
                    if (isOrigin) activeOrigin = chosen.name;
                    else activeDest = chosen.name;
                    tryComputeRoute();
                });
            });
            inputEl.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const match = findStation(inputEl.value, metroOnlyStations);
                    if (match) {
                        inputEl.value = match.name;
                        hideDropdown(resultsEl);
                        if (isOrigin) activeOrigin = match.name;
                        else activeDest = match.name;
                        tryComputeRoute();
                        inputEl.blur();
                    }
                }
            });
        }
        bindRouteField(originInput, originResults, true);
        bindRouteField(destInput, destResults, false);

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                renderDropdown(searchResults, searchInput, searchInput.value, STATIONS, focusStation);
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
                        hideDropdown(searchResults);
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

        viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
            hideAllDropdowns();
            const factor = e.deltaY < 0 ? 1.40 : 1 / 1.40;
            zoomAt(factor, e.clientX, e.clientY, false);
        }, { passive: false });

        viewport.addEventListener('dblclick', (e) => {
            if (Date.now() - lastTouchDoubleTapAt < 450) return;
            if (scale < minScale * 2.2) {
                zoomAt(3.0, e.clientX, e.clientY, true);
            } else {
                fitToViewport(true);
            }
        });

        viewport.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            hideAllDropdowns();
            routeAutoFramed = false;
            const ae = document.activeElement;
            if (ae && (ae === searchInput || ae === originInput || ae === destInput)) {
                ae.blur();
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
                const nextScale = Math.min(maxScale, Math.max(minScale * 0.95, scale * ratio));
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

        const handleViewportResize = () => {
            if (!dialog.open) return;
            if (activeRoutes.length && routeAutoFramed && currentMode === 'red') {
                drawRouteOnMap(activeRoutes[selectedRouteIdx], false);
            } else if (!activePin && !activeRoutes.length) {
                fitToViewport(false);
            }
        };
        window.addEventListener('resize', handleViewportResize);
        if (window.visualViewport) {
            window.visualViewport.addEventListener('resize', handleViewportResize);
        }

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
