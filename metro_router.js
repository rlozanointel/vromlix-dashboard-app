/**
 * Calculador de Rutas Offline del Metro CDMX (Un solo acceso $5 MXN)
 * Usa distancias reales entre estaciones y tiempos reales de caminata + espera en transbordos.
 */
window.VromlixMetroRouter = (function () {
    'use strict';

    const LINES = {"1": {"color": "#f04e98", "stations": ["Observatorio", "Tacubaya", "Juanacatlán", "Chapultepec", "Sevilla", "Insurgentes", "Cuauhtémoc", "Balderas", "Salto del Agua", "Isabel la Católica", "Pino Suárez", "Merced", "Candelaria", "San Lázaro", "Moctezuma", "Balbuena", "Boulevard Puerto Aéreo", "Gómez Farías", "Zaragoza", "Pantitlán"], "times": [3.1, 2.9, 2.4, 1.5, 2.0, 2.2, 1.5, 1.6, 1.5, 1.5, 1.9, 1.6, 1.8, 1.5, 2.0, 1.9, 1.8, 2.3, 2.2]}, "2": {"color": "#005eb8", "stations": ["Cuatro Caminos", "Panteones", "Tacuba", "Cuitláhuac", "Popotla", "Colegio Militar", "Normal", "San Cosme", "Revolución", "Hidalgo", "Bellas Artes", "Allende", "Zócalo / Tenochtitlán", "Pino Suárez", "San Antonio Abad", "Chabacano", "Viaducto", "Xola", "Villa de Cortés", "Nativitas", "Portales", "Ermita", "General Anaya", "Tasqueña"], "times": [3.0, 3.3, 1.8, 1.9, 1.5, 1.8, 1.9, 1.8, 1.9, 1.6, 1.4, 1.6, 1.8, 2.5, 1.9, 2.2, 1.6, 2.0, 2.0, 2.6, 2.5, 2.0, 2.7]}, "3": {"color": "#939600", "stations": ["Indios Verdes", "Deportivo 18 de Marzo", "Potrero", "La Raza", "Tlatelolco", "Guerrero", "Hidalgo", "Juárez", "Balderas", "Niños Héroes / Poder Judicial CDMX", "Hospital General", "Centro Médico", "Etiopía / Plaza de la Transparencia", "Eugenia", "División del Norte", "Zapata", "Coyoacán", "Viveros / Derechos Humanos", "Miguel Ángel de Quevedo", "Copilco", "Universidad"], "times": [2.9, 2.5, 2.7, 3.4, 2.6, 2.0, 1.3, 1.8, 2.0, 1.8, 1.8, 2.9, 2.5, 2.0, 2.6, 2.7, 2.4, 2.2, 2.7, 3.0]}, "4": {"color": "#5bc2c4", "stations": ["Martín Carrera", "Talismán", "Bondojito", "Consulado", "Canal del Norte", "Morelos", "Candelaria", "Fray Servando", "Jamaica", "Santa Anita"], "times": [2.8, 2.6, 1.9, 2.4, 2.4, 2.6, 2.1, 2.7, 2.1]}, "5": {"color": "#ffd100", "stations": ["Politécnico", "Instituto del Petróleo", "Autobuses del Norte", "La Raza", "Misterios", "Valle Gómez", "Consulado", "Eduardo Molina", "Aragón", "Oceanía", "Terminal Aérea", "Hangares", "Pantitlán"], "times": [3.0, 2.7, 2.6, 2.6, 2.7, 1.6, 2.6, 2.2, 2.7, 2.7, 2.5, 3.6]}, "6": {"color": "#da291c", "stations": ["El Rosario", "Tezozómoc", "UAM-Azcapotzalco", "Ferrería / Arena Ciudad de México", "Norte 45", "Vallejo", "Instituto del Petróleo", "Lindavista", "Deportivo 18 de Marzo", "La Villa-Basílica", "Martín Carrera"], "times": [2.6, 2.5, 2.8, 2.7, 1.8, 2.7, 2.4, 2.4, 2.0, 3.3]}, "7": {"color": "#ee7623", "stations": ["El Rosario", "Aquiles Serdán", "Camarones", "Refinería", "Tacuba", "San Joaquín", "Polanco", "Auditorio", "Constituyentes", "Tacubaya", "San Pedro de los Pinos", "San Antonio", "Mixcoac", "Barranca del Muerto"], "times": [3.5, 3.1, 2.5, 2.6, 3.5, 2.8, 2.1, 3.4, 2.5, 2.8, 1.9, 2.2, 3.4]}, "8": {"color": "#009a44", "stations": ["Garibaldi / Lagunilla", "Bellas Artes", "San Juan de Letrán", "Salto del Agua", "Doctores", "Obrera", "Chabacano", "La Viga", "Santa Anita", "Coyuya", "Iztacalco", "Apatlaco", "Aculco", "Escuadrón 201", "Atlalilco", "Iztapalapa", "Cerro de la Estrella", "UAM-I", "Constitución de 1917"], "times": [2.1, 1.4, 1.5, 1.6, 2.2, 2.3, 2.4, 1.6, 2.3, 2.5, 2.4, 1.7, 2.2, 3.0, 3.2, 2.0, 2.8, 2.9]}, "9": {"color": "#5b3427", "stations": ["Tacubaya", "Patriotismo", "Chilpancingo", "Centro Médico", "Lázaro Cárdenas", "Chabacano", "Jamaica", "Mixiuhca", "Velódromo", "Ciudad Deportiva", "Puebla", "Pantitlán"], "times": [2.3, 2.5, 3.1, 2.5, 2.3, 3.2, 2.2, 2.4, 2.8, 2.2, 2.9]}, "A": {"color": "#9b26b6", "stations": ["Pantitlán", "Agrícola Oriental", "Canal de San Juan", "Tepalcates", "Guelatao", "Peñón Viejo", "Acatitla", "Santa Marta", "Los Reyes", "La Paz"], "times": [3.1, 2.8, 3.4, 2.9, 4.8, 3.3, 2.7, 4.0, 4.0]}, "B": {"color": "#007a53", "stations": ["Buenavista", "Guerrero", "Garibaldi / Lagunilla", "Lagunilla", "Tepito", "Morelos", "San Lázaro", "Ricardo Flores Magón", "Romero Rubio", "Oceanía", "Deportivo Oceanía", "Bosque de Aragón", "Villa de Aragón", "Nezahualcóyotl", "Impulsora", "Río de los Remedios", "Múzquiz", "Ecatepec", "Olímpica", "Plaza Aragón", "Ciudad Azteca"], "times": [1.9, 1.7, 2.2, 1.7, 1.8, 2.6, 2.9, 2.5, 2.1, 2.4, 2.9, 2.2, 3.1, 3.3, 1.6, 2.9, 3.5, 1.8, 2.1, 1.8]}, "12": {"color": "#b6985a", "stations": ["Mixcoac", "Insurgentes Sur", "Hospital 20 de Noviembre", "Zapata", "Parque de los Venados", "Eje Central", "Ermita", "Mexicaltzingo", "Atlalilco", "Culhuacán", "San Andrés Tomatlán", "Lomas Estrella", "Calle 11", "Periférico Oriente", "Tezonco", "Olivos", "Nopalera", "Zapotitlán", "Tlaltenco", "Tláhuac"], "times": [2.2, 1.9, 1.5, 1.8, 2.9, 2.4, 4.1, 3.9, 3.8, 2.5, 2.6, 2.4, 2.8, 3.4, 1.7, 3.2, 2.8, 2.5, 3.0]}};

    // Tiempo promedio de espera al abordar otra línea en transbordo (min)
    const BOARD_WAIT = {
        '1': 2, '2': 2, '3': 2, '4': 3.5, '5': 2.5, '6': 2.5,
        '7': 2.5, '8': 2, '9': 2, 'A': 2.5, 'B': 2, '12': 2
    };

    // Caminata real estimada por transbordo (min)
    const TRANSFER_WALK = {
        'Atlalilco|8|12': 10,
        'Ermita|2|12': 9,
        'La Raza|3|5': 10,
        'Instituto del Petróleo|5|6': 9,
        'Garibaldi / Lagunilla|8|B': 8,
        'Tacubaya|1|7': 8, 'Tacubaya|7|9': 8, 'Tacubaya|1|9': 3,
        'Pantitlán|1|5': 9, 'Pantitlán|1|A': 9, 'Pantitlán|5|9': 9, 'Pantitlán|9|A': 9,
        'Pantitlán|1|9': 5, 'Pantitlán|5|A': 6,
        'Chabacano|2|9': 2.5, 'Chabacano|8|9': 2.5, 'Chabacano|2|8': 4,
        'Balderas|1|3': 3, 'Hidalgo|2|3': 3, 'Bellas Artes|2|8': 3,
        'Pino Suárez|1|2': 3.5, 'Salto del Agua|1|8': 3.5, 'Centro Médico|3|9': 3,
        'Guerrero|3|B': 3.5, 'Candelaria|1|4': 3.5, 'Jamaica|4|9': 3.5,
        'Santa Anita|4|8': 3, 'Zapata|3|12': 3.5, 'Mixcoac|7|12': 4,
        'Tacuba|2|7': 5, 'El Rosario|6|7': 4, 'Deportivo 18 de Marzo|3|6': 5,
        'Martín Carrera|4|6': 4.5, 'Consulado|4|5': 4, 'Morelos|4|B': 4.5,
        'San Lázaro|1|B': 5, 'Oceanía|5|B': 4
    };

    function getTransferInfo(station, l1, l2) {
        const walk = TRANSFER_WALK[`${station}|${l1}|${l2}`] || TRANSFER_WALK[`${station}|${l2}|${l1}`] || 5;
        const wait = BOARD_WAIT[l2] || 2;
        return {
            walk,
            total: walk + wait,
            isLong: walk >= 8,
            isFast: walk <= 3.5
        };
    }

    const adj = {};
    const stationLines = {};
    for (const [lid, meta] of Object.entries(LINES)) {
        const sts = meta.stations;
        const tms = meta.times;
        for (let i = 0; i < sts.length; i++) {
            const s = sts[i];
            if (!stationLines[s]) stationLines[s] = [];
            if (!stationLines[s].includes(lid)) stationLines[s].push(lid);
            const keyA = `${s}|${lid}`;
            if (!adj[keyA]) adj[keyA] = [];
            if (i < sts.length - 1) {
                const nextS = sts[i + 1];
                const keyB = `${nextS}|${lid}`;
                if (!adj[keyB]) adj[keyB] = [];
                adj[keyA].push({ to: keyB, station: nextS, line: lid, cost: tms[i], isTransfer: false, walk: 0 });
                adj[keyB].push({ to: keyA, station: s, line: lid, cost: tms[i], isTransfer: false, walk: 0 });
            }
        }
    }

    for (const [s, ls] of Object.entries(stationLines)) {
        for (let i = 0; i < ls.length; i++) {
            for (let j = 0; j < ls.length; j++) {
                if (i === j) continue;
                const l1 = ls[i];
                const l2 = ls[j];
                const info = getTransferInfo(s, l1, l2);
                adj[`${s}|${l1}`].push({
                    to: `${s}|${l2}`,
                    station: s,
                    line: l2,
                    cost: info.total,
                    isTransfer: true,
                    walk: info.walk,
                    isLong: info.isLong,
                    isFast: info.isFast
                });
            }
        }
    }

    function runDijkstra(origin, dest, transferPenalty) {
        if (!stationLines[origin] || !stationLines[dest] || origin === dest) return null;
        const dist = {};
        const realTime = {};
        const prev = {};
        const visited = new Set();
        const queue = [];

        for (const l of stationLines[origin]) {
            const k = `${origin}|${l}`;
            dist[k] = 0;
            realTime[k] = 0;
            queue.push({ key: k, cost: 0, time: 0 });
        }

        let endKey = null;
        while (queue.length) {
            queue.sort((a, b) => a.cost - b.cost);
            const cur = queue.shift();
            if (visited.has(cur.key)) continue;
            visited.add(cur.key);

            const [curStation] = cur.key.split('|');
            if (curStation === dest) {
                endKey = cur.key;
                break;
            }

            for (const edge of (adj[cur.key] || [])) {
                if (visited.has(edge.to)) continue;
                const nextCost = cur.cost + edge.cost + (edge.isTransfer ? transferPenalty : 0);
                const nextTime = cur.time + edge.cost;
                if (dist[edge.to] === undefined || nextCost < dist[edge.to]) {
                    dist[edge.to] = nextCost;
                    realTime[edge.to] = nextTime;
                    prev[edge.to] = { fromKey: cur.key, edge };
                    queue.push({ key: edge.to, cost: nextCost, time: nextTime });
                }
            }
        }

        if (!endKey) return null;

        const rawEdges = [];
        let trace = endKey;
        while (prev[trace]) {
            rawEdges.push(prev[trace]);
            trace = prev[trace].fromKey;
        }
        rawEdges.reverse();

        const legs = [];
        let pendingTransfer = null;
        let curLeg = null;

        for (const item of rawEdges) {
            const [fromStation, fromLine] = item.fromKey.split('|');
            const e = item.edge;
            if (e.isTransfer) {
                if (curLeg) {
                    legs.push(curLeg);
                    curLeg = null;
                }
                pendingTransfer = {
                    station: e.station,
                    fromLine,
                    toLine: e.line,
                    minutes: Math.round(e.cost),
                    walkMinutes: Math.round(e.walk),
                    isLong: e.isLong,
                    isFast: e.isFast
                };
            } else {
                if (!curLeg) {
                    curLeg = {
                        line: e.line,
                        color: LINES[e.line].color,
                        from: fromStation,
                        to: e.station,
                        stations: [fromStation, e.station],
                        minutes: e.cost,
                        transferBefore: pendingTransfer
                    };
                    pendingTransfer = null;
                } else {
                    curLeg.to = e.station;
                    curLeg.stations.push(e.station);
                    curLeg.minutes += e.cost;
                }
            }
        }
        if (curLeg) legs.push(curLeg);

        for (const leg of legs) {
            const list = LINES[leg.line].stations;
            const i1 = list.indexOf(leg.from);
            const i2 = list.indexOf(leg.to);
            leg.direction = i2 > i1 ? list[list.length - 1] : list[0];
            leg.stops = Math.abs(i2 - i1);
            leg.minutes = Math.round(leg.minutes);
        }

        const totalMinutes = Math.round(realTime[endKey]);
        const transfersCount = legs.reduce((acc, l) => acc + (l.transferBefore ? 1 : 0), 0);
        const totalStops = legs.reduce((acc, l) => acc + l.stops, 0);

        return {
            totalMinutes,
            transfersCount,
            totalStops,
            legs,
            signature: legs.map(l => `${l.line}:${l.from}->${l.to}`).join('|')
        };
    }

    function findRoutes(origin, dest) {
        const fastest = runDijkstra(origin, dest, 0);
        if (!fastest) return [];
        fastest.tag = '⚡ Más rápida';
        const results = [fastest];

        const minTransfers = runDijkstra(origin, dest, 600);
        if (minTransfers && minTransfers.signature !== fastest.signature) {
            minTransfers.tag = minTransfers.transfersCount < fastest.transfersCount
                ? '🔁 Menos transbordos'
                : '🔀 Alternativa';
            results.push(minTransfers);
        }
        return results;
    }

    function getMetroStations() {
        return Object.keys(stationLines).sort((a, b) => a.localeCompare(b, 'es'));
    }

    return {
        LINES,
        findRoutes,
        getMetroStations,
        hasStation: (s) => Boolean(stationLines[s])
    };
})();
