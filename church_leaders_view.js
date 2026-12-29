// =========================================================================
// VROMLIX CHURCH LEADERS & PROPHETS VIEW (Iglesia -> 👥 Líderes)
// Organigrama SUD (Mundial, México, Estaca Churubusco, Barrio Estrella)
// + Profetas Históricos (Mayores, Menores, Libro de Mormón y Restauración)
// =========================================================================

(function () {
    'use strict';

    let activeLeaderSection = 'org'; // 'org' | 'profetas'
    let leaderSearchQuery = '';

    const ORG_TIERS = [
        {
            id: 'primera_presidencia',
            icon: '🏛️',
            title: 'Primera Presidencia',
            subtitle: 'Reorganizada en octubre de 2025',
            openByDefault: true,
            members: [
                { name: 'Dallin H. Oaks', role: 'Presidente de la Iglesia (Profeta, Vidente y Revelador)', spouse: 'Kristen M. Oaks', detail: 'Apartado el 14 de octubre de 2025' },
                { name: 'Henry B. Eyring', role: 'Primer Consejero en la Primera Presidencia', spouse: 'Kathleen Johnson Eyring († 2023)', detail: 'También Presidente del Cuórum de los Doce' },
                { name: 'D. Todd Christofferson', role: 'Segundo Consejero en la Primera Presidencia', spouse: 'Katherine Jacob Christofferson', detail: 'Llamado a la Primera Presidencia en oct 2025' }
            ]
        },
        {
            id: 'doce_apostoles',
            icon: '📜',
            title: 'Cuórum de los Doce Apóstoles',
            subtitle: 'En orden de antigüedad (actualizado a 2026)',
            openByDefault: false,
            members: [
                { name: 'Henry B. Eyring', role: 'Presidente del Cuórum (en la 1ª Presidencia)', spouse: '', detail: '1° en antigüedad del Cuórum' },
                { name: 'Dieter F. Uchtdorf', role: 'Presidente Interino del Cuórum de los Doce', spouse: 'Harriet Reich Uchtdorf', detail: 'Dirige el Cuórum en funciones activas' },
                { name: 'David A. Bednar', role: 'Apóstol', spouse: 'Susan Kae Robinson', detail: 'Llamado en octubre de 2004' },
                { name: 'Quentin L. Cook', role: 'Apóstol', spouse: 'Mary Gaddie Cook', detail: 'Llamado en octubre de 2007' },
                { name: 'Neil L. Andersen', role: 'Apóstol', spouse: 'Kathy Williams Andersen', detail: 'Llamado en abril de 2009' },
                { name: 'Ronald A. Rasband', role: 'Apóstol', spouse: 'Melanie Twitchell Rasband', detail: 'Llamado en octubre de 2015' },
                { name: 'Gary E. Stevenson', role: 'Apóstol', spouse: 'Lesa Jean Higley Stevenson', detail: 'Llamado en octubre de 2015' },
                { name: 'Dale G. Renlund', role: 'Apóstol', spouse: 'Ruth Lybbert Renlund', detail: 'Llamado en octubre de 2015' },
                { name: 'Gerrit W. Gong', role: 'Apóstol', spouse: 'Susan Lindsay Gong', detail: 'Llamado en marzo de 2018' },
                { name: 'Ulisses Soares', role: 'Apóstol', spouse: 'Rosana Fernandes Morgado', detail: 'Llamado en marzo de 2018' },
                { name: 'Patrick Kearon', role: 'Apóstol', spouse: 'Jennifer Hulme Kearon', detail: 'Llamado en diciembre de 2023' },
                { name: 'Gérald Caussé', role: 'Apóstol', spouse: 'Valérie Lucienne Babin Caussé', detail: 'Ex Obispo Presidente; llamado en nov 2025' },
                { name: 'Clark G. Gilbert', role: 'Apóstol', spouse: 'Christine Calder Gilbert', detail: 'Ordenado el 12 de febrero de 2026' }
            ]
        },
        {
            id: 'obispado_y_auxiliares',
            icon: '🧭',
            title: 'Obispado Presidente y Organizaciones Generales',
            subtitle: 'Administración temporal, Socorro, Jóvenes, Escuela Dominical y Primaria',
            openByDefault: false,
            members: [
                { name: 'W. Christopher Waddell', role: 'Obispo Presidente (16.º)', spouse: '', detail: 'Asuntos temporales, bienestar y capillas (nov 2025)' },
                { name: 'L. Todd Budge · Sean Douglas', role: '1er y 2do Consejero — Obispado Presidente', spouse: '', detail: 'Reorganizado en noviembre de 2025' },
                { name: 'Camille N. Johnson', role: 'Presidenta General de la Sociedad de Socorro', spouse: '', detail: 'Organización mundial de mujeres adultas' },
                { name: 'Emily Belle Freeman', role: 'Presidenta General de las Mujeres Jóvenes', spouse: '', detail: 'Desde agosto de 2023' },
                { name: 'Timothy L. Farnes', role: 'Presidente General de los Hombres Jóvenes', spouse: '', detail: 'Consejeros: David J. Wunderli y Sean R. Dixon (abr 2025)' },
                { name: 'Paul V. Johnson', role: 'Presidente General de la Escuela Dominical', spouse: '', detail: 'Consejeros: Chad H. Webb y Gabriel W. Reid' },
                { name: 'Rosemary K. Chibota', role: 'Presidenta General de la Primaria', spouse: '', detail: 'En funciones desde el 1 de agosto de 2026' }
            ]
        },
        {
            id: 'area_mexico',
            icon: '🇲🇽',
            title: 'Presidencia de Área México (2026–2027)',
            subtitle: 'Formato conjunto vigente desde el 1 de agosto de 2026',
            openByDefault: true,
            members: [
                { name: 'Élder Moisés Villanueva', role: 'Presidente del Área México', spouse: '', detail: 'Dirige los consejos y estacas de México' },
                { name: 'Élder José L. Alonso', role: 'Miembro de la Presidencia de Área México', spouse: '', detail: 'Setenta Autoridad General' },
                { name: 'Élder Brik V. Eyre', role: 'Miembro de la Presidencia de Área México', spouse: '', detail: 'Setenta Autoridad General' },
                { name: 'Élder Jorge M. Alvarado', role: 'Miembro de la Presidencia de Área México', spouse: '', detail: 'Integrado desde agosto de 2026' }
            ]
        },
        {
            id: 'estaca_y_barrio',
            icon: '⛪',
            title: 'Estaca Churubusco y Barrio Estrella (CDMX)',
            subtitle: 'Tu unidad local, horarios, templo asignado y contactos registrados',
            openByDefault: true,
            locationCard: {
                capilla: 'Bahamas #74, Col. Lomas Estrella 1a. Sección, Iztapalapa, C.P. 09890 (Metro Lomas Estrella L12)',
                estaca: 'Centro de Estaca Churubusco: Cerro de Jesús #115, Col. Campestre Churubusco, Coyoacán, C.P. 04200 (incluye Centro FamilySearch)',
                horario: 'Sacramental: Domingos 10:00 hrs · Clases (Quórum / Esc. Dominical): ~11:20 hrs',
                templo: 'Templo asignado: Templo de la Ciudad de México (San Juan de Aragón)'
            },
            members: [
                { name: 'Obispo Cortés (Alejandro Alexis)', role: 'Obispo — Barrio Estrella', spouse: '', detail: 'Entrevistas: mar–vie desde 18:00 hrs y sábados 9:00–12:00 hrs' },
                { name: 'Primer Consejero del Barrio', role: '1er Consejero del Obispado', spouse: '', detail: 'Coordinación dominical hacia Escuela Dominical' },
                { name: 'Hno. Moisés ("Moy")', role: 'Secretario / Apoyo en Barrio Estrella', spouse: '', detail: 'Agenda entrevistas y comparte vacantes en grupo del Cuórum' },
                { name: 'Hno. Miguel Arturo Nocedal', role: '1er Consejero — Cuórum de Élderes', spouse: '', detail: 'Ing. Civil (BUAP), oriundo de Puebla' },
                { name: 'Hna. Paty Carranza', role: 'Presidencia — Sociedad de Socorro', spouse: '', detail: 'Barrio Estrella' },
                { name: 'Élder Aldaco & Élder Cortés', role: 'Misioneros de Tiempo Completo', spouse: '', detail: 'Tel. compartido: +52 55 7903 1316 (Mérida / Colombia)' }
            ]
        }
    ];

    const PROPHETS_GROUPS = [
        {
            id: 'mayores',
            icon: '📖',
            title: 'Profetas Mayores (Antiguo Testamento)',
            badge: '4 libros extensos',
            note: 'En la Biblia, "Mayor" y "Menor" mide únicamente la extensión escrita del libro, NO su importancia doctrinal ni autoridad.',
            items: [
                { name: 'Isaías', period: '~740–700 a.C. (Reino de Judá)', focus: 'Testigo mesiánico clave; profecías sobre Cristo y los últimos días muy citadas por Nefi y Jesús en 3 Nefi.' },
                { name: 'Jeremías', period: '~627–586 a.C. (Caída de Jerusalén)', focus: 'Advirtió de la cautividad en Babilonia y profetizó un "nuevo pacto" escrito en el corazón (contemporáneo de Lehi).' },
                { name: 'Ezequiel', period: '~593–571 a.C. (Exilio en Babilonia)', focus: 'Visión de los dos palos (Judá y José = Biblia y Libro de Mormón, Ez. 37) y templo futuro.' },
                { name: 'Daniel', period: '~605–536 a.C. (Babilonia / Persia)', focus: 'Fidelidad en el exilio y profecía de la "piedra cortada sin mano" que llena la tierra (el reino de Dios en los últimos días).' }
            ]
        },
        {
            id: 'menores',
            icon: '📜',
            title: 'Los 12 Profetas Menores (Antiguo Testamento)',
            badge: '12 libros breves',
            note: 'Escritos reunidos en un solo rollo en la antigüedad por ser más cortos; tienen plena autoridad profética.',
            items: [
                { name: 'Oseas', period: '~750–725 a.C.', focus: '"Misericordia quiero, y no sacrificio" (Os. 6:6); fidelidad de convenio con Jehová.' },
                { name: 'Joel', period: '~siglo IX o V a.C.', focus: '"Derramaré mi Espíritu sobre toda carne" (citado por Moroni a José Smith en 1823).' },
                { name: 'Amós', period: '~760 a.C.', focus: '"No hará nada Jehová el Señor sin que revele su secreto a sus siervos los profetas" (Amós 3:7) y hambre de oír la palabra (8:11).' },
                { name: 'Abdías', period: '~586 a.C.', focus: 'Libro más breve del AT: salvadores en el monte de Sion (conexión SUD con la obra vicaria del templo).' },
                { name: 'Jonás', period: '~780 a.C.', focus: 'Misericordia de Dios para todas las naciones (Nínive) y señal de tres días.' },
                { name: 'Miqueas', period: '~735–700 a.C.', focus: 'Profetizó que el Mesías nacería en Belén y resumió el deber humano: hacer justicia, amar misericordia y humillarse.' },
                { name: 'Nahúm', period: '~650 a.C.', focus: 'Justicia divina sobre el imperio asirio; refugio del Señor en el día de angustia.' },
                { name: 'Habacuc', period: '~612 a.C.', focus: '"Mas el justo por su fe vivirá"; confiar en Dios aun ante tiempos turbulentos.' },
                { name: 'Sofonías', period: '~630 a.C.', focus: 'Llamado a buscar humildad y justicia antes del "día de Jehová"; promesa de un lenguaje puro.' },
                { name: 'Hageo', period: '520 a.C.', focus: 'Exhortó a reconstruir con prioridad el Templo de Jerusalén al volver del exilio.' },
                { name: 'Zacarías', period: '520–518 a.C.', focus: 'Profecías detalladas de la entrada triunfal en pollino, las 30 piezas de plata y la Segunda Venida en el Monte de los Olivos.' },
                { name: 'Malaquías', period: '~430 a.C.', focus: 'Diezmos ("probadme ahora en esto") y regreso de Elías el profeta para volver el corazón de los padres hacia los hijos (DyC 2 / 110).' }
            ]
        },
        {
            id: 'bofm_y_restauracion',
            icon: '🌎',
            title: 'Libro de Mormón y Dispensación de la Restauración',
            badge: 'Testigos clave SUD',
            note: 'En la doctrina SUD la línea profética continúa sin interrupción en las Américas y en nuestra época.',
            items: [
                { name: 'Libro de Mormón (600 a.C. – 421 d.C.)', period: 'América antigua', focus: 'Lehi, Nefi, Jacob, Rey Benjamín, Abinadí, Alma (padre e hijo), Helamán, Nefi (hijo de Helamán), Samuel el Lamanita, Mormón, Éter y Moroni.' },
                { name: 'Restauración (1830 – 2026)', period: 'Últimos días', focus: '1. José Smith · 2. Brigham Young · 3. John Taylor · 4. Wilford Woodruff · 5. Lorenzo Snow · 6. Joseph F. Smith · 7. Heber J. Grant · 8. George Albert Smith · 9. David O. McKay · 10. Joseph Fielding Smith · 11. Harold B. Lee · 12. Spencer W. Kimball · 13. Ezra Taft Benson · 14. Howard W. Hunter · 15. Gordon B. Hinckley · 16. Thomas S. Monson · 17. Russell M. Nelson · 18. Dallin H. Oaks (actual).' }
            ]
        }
    ];

    function esc(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    window.switchChurchLeadersSection = function (section) {
        activeLeaderSection = section === 'profetas' ? 'profetas' : 'org';
        const btnOrg = document.getElementById('btn-leaders-org');
        const btnProf = document.getElementById('btn-leaders-profetas');
        if (btnOrg) btnOrg.classList.toggle('active', activeLeaderSection === 'org');
        if (btnProf) btnProf.classList.toggle('active', activeLeaderSection === 'profetas');
        renderChurchLeadersView();
    };

    window.filterChurchLeaders = function (q) {
        leaderSearchQuery = (q || '').toLowerCase().trim();
        renderChurchLeadersView();
    };

    function renderChurchLeadersView() {
        const container = document.getElementById('church-leaders-container');
        if (!container) return;

        const q = leaderSearchQuery;

        if (activeLeaderSection === 'org') {
            const blocks = ORG_TIERS.map(tier => {
                const matchedMembers = tier.members.filter(m => {
                    if (!q) return true;
                    return `${m.name} ${m.role} ${m.spouse} ${m.detail}`.toLowerCase().includes(q);
                });
                const locMatch = tier.locationCard && (!q || JSON.stringify(tier.locationCard).toLowerCase().includes(q));
                if (matchedMembers.length === 0 && !locMatch) return '';

                const locHtml = tier.locationCard ? `
                    <div class="leaders-location-box">
                        <div><strong>📍 Capilla Barrio Estrella:</strong> ${esc(tier.locationCard.capilla)}</div>
                        <div><strong>🏛️ Centro de Estaca Churubusco:</strong> ${esc(tier.locationCard.estaca)}</div>
                        <div><strong>🕒 Horarios:</strong> ${esc(tier.locationCard.horario)}</div>
                        <div><strong>⛩️ Templo:</strong> ${esc(tier.locationCard.templo)}</div>
                    </div>
                ` : '';

                const rowsHtml = matchedMembers.map(m => `
                    <div class="leader-row-item">
                        <div class="leader-row-main">
                            <span class="leader-row-name">${esc(m.name)}</span>
                            <span class="leader-row-role">${esc(m.role)}</span>
                        </div>
                        ${m.spouse ? `<div class="leader-row-spouse">💍 Cónyuge: ${esc(m.spouse)}</div>` : ''}
                        ${m.detail ? `<div class="leader-row-detail">${esc(m.detail)}</div>` : ''}
                    </div>
                `).join('');

                return `
                    <details class="leaders-accordion" ${(tier.openByDefault || q) ? 'open' : ''}>
                        <summary class="leaders-accordion-summary">
                            <span>${tier.icon} <strong>${esc(tier.title)}</strong> <small style="color:var(--text-muted); font-weight:400;">· ${esc(tier.subtitle)}</small></span>
                            <span class="wa-recordings-count">${matchedMembers.length}</span>
                        </summary>
                        <div class="leaders-accordion-body">
                            ${locHtml}
                            <div class="leaders-list-grid">${rowsHtml}</div>
                        </div>
                    </details>
                `;
            }).join('');

            container.innerHTML = blocks || '<div class="agent-empty-state"><p>Sin coincidencias en el organigrama.</p></div>';
            return;
        }

        const prophetBlocks = PROPHETS_GROUPS.map(grp => {
            const matched = grp.items.filter(it => {
                if (!q) return true;
                return `${it.name} ${it.period} ${it.focus}`.toLowerCase().includes(q);
            });
            if (matched.length === 0) return '';
            const itemsHtml = matched.map(it => `
                <div class="leader-row-item">
                    <div class="leader-row-main">
                        <span class="leader-row-name">${esc(it.name)}</span>
                        <span class="leader-row-role">${esc(it.period)}</span>
                    </div>
                    <div class="leader-row-detail">${esc(it.focus)}</div>
                </div>
            `).join('');

            return `
                <details class="leaders-accordion" open>
                    <summary class="leaders-accordion-summary">
                        <span>${grp.icon} <strong>${esc(grp.title)}</strong></span>
                        <span class="wa-recordings-count">${esc(grp.badge)}</span>
                    </summary>
                    <div class="leaders-accordion-body">
                        <div class="leaders-note-banner">${esc(grp.note)}</div>
                        <div class="leaders-list-grid">${itemsHtml}</div>
                    </div>
                </details>
            `;
        }).join('');

        container.innerHTML = prophetBlocks || '<div class="agent-empty-state"><p>Sin coincidencias en profetas.</p></div>';
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderChurchLeadersView);
    } else {
        renderChurchLeadersView();
    }
})();
