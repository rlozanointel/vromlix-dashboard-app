
function openYtVideo(url) {
    window.open(url, '_blank');
}
/* -------------------------------------------------------------
   VROMLIX OS Light Dashboard JS
   Core Interaction Engine - Version 1.3
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    initMainNavigation();
    initClock();
    initWeather();
    initWhiteboard();
    initTasks();
    initPrayers();
    initClasses();
    initAudioPhoneSync();
    initMedia();
    initDownloads();
    initChats();
});

// ==========================================
// MAIN NAVIGATION ENGINE (MENÚS/PÁGINAS UNIFICADAS)
// ==========================================
function initMainNavigation() {
    const navButtons = document.querySelectorAll('.nav-tab-btn');
    const views = document.querySelectorAll('.dashboard-view');
    const savedView = localStorage.getItem('activeDashboardView') || 'view-principal';

    function switchView(viewId, subviewId) {
        const targetSub = subviewId || (viewId === 'view-iglesia' ? (localStorage.getItem('vromlix_iglesia_subview') || 'oraciones') : '');
        navButtons.forEach(btn => {
            const matchesView = btn.getAttribute('data-view') === viewId;
            const btnSub = btn.getAttribute('data-subview') || '';
            const isActive = matchesView && (!btnSub || btnSub === targetSub);
            btn.classList.toggle('active', isActive);
        });
        views.forEach(v => {
            v.classList.toggle('active', v.id === viewId);
        });
        localStorage.setItem('activeDashboardView', viewId);
        if (viewId === 'view-iglesia' && targetSub && typeof window.switchMormonSubview === 'function') {
            window.switchMormonSubview(targetSub);
        }
    }

    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetView = btn.getAttribute('data-view');
            const targetSub = btn.getAttribute('data-subview') || '';
            switchView(targetView, targetSub);
            // Actualizar URL sin provocar scroll brusco hacia abajo
            if (history.replaceState) {
                history.replaceState(null, null, '#' + targetView);
            } else {
                window.location.hash = targetView;
            }
            // Asegurar que la barra de navegación permanezca visible arriba
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    window.switchDashboardView = switchView;

    const hashView = window.location.hash.replace('#', '');
    if (hashView && document.getElementById(hashView)) {
        switchView(hashView);
        window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (document.getElementById(savedView)) {
        switchView(savedView);
    } else {
        switchView('view-principal');
    }
}

// Handlers para el Banner de Atención Requerida
window.vromlixGoToAgenteOps = function() {
    if (typeof window.switchDashboardView === 'function') {
        window.switchDashboardView('view-agente-ops');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
};

window.vromlixDismissAttentionBanner = function() {
    const banner = document.getElementById('dashboard-attention-banner');
    if (banner) banner.style.display = 'none';
};

// ==========================================
// UTILITIES & NOTIFICATIONS
// ==========================================

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '';
    if (type === 'success') {
        icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    } else {
        icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
    }
    
    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse ease-in forwards';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 2700);
}

function debounce(func, delay) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => func.apply(this, args), delay);
    };
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/**
 * Abre una nota de Obsidian en segundo plano usando format=json
 * para evitar dejar una pestaña vacía abierta en Firefox/navegador.
 */
window.openObsidianNote = async function(evt, vaultPath) {
    if (evt) {
        if (evt.preventDefault) evt.preventDefault();
        if (evt.stopPropagation) evt.stopPropagation();
    }
    if (!vaultPath) {
        if (typeof showToast === 'function') showToast('No hay nota asociada', 'error');
        return;
    }
    try {
        if (typeof showToast === 'function') {
            showToast('🧠 Abriendo nota en Obsidian...', 'info');
        }
        const res = await fetch(`/api/open-note?path=${encodeURIComponent(vaultPath)}&format=json`);
        const data = await res.json();
        if (!res.ok || !data.success) {
            throw new Error(data.error || 'No se pudo abrir la nota');
        }
        if (typeof showToast === 'function') {
            showToast('✅ Nota abierta en Obsidian', 'success');
        }
    } catch (err) {
        console.warn('Fallback abriendo nota:', err);
        window.open(`/api/open-note?path=${encodeURIComponent(vaultPath)}`, '_blank');
    }
};

// ==========================================
// BINARY CLOCK (Puebla / CDMX Timezone - 6 bits Aligned)
// Drift-Free Epoch Sync & Android Lock/Suspend Wakeup Fix
// ==========================================
function initClock() {
    const timeEl = document.getElementById('current-time');
    const dateEl = document.getElementById('current-date');
    
    function setBits(rowId, val, numBits) {
        const row = document.getElementById(rowId);
        if (!row) return;
        const bits = row.querySelectorAll('.bit');
        
        for (let i = 0; i < numBits; i++) {
            // Power of 2 from left to right (highest to lowest, e.g. 32, 16, 8, 4, 2, 1)
            const power = 1 << (numBits - 1 - i);
            const bitEl = bits[i];
            if (bitEl) {
                if ((val & power) !== 0) {
                    bitEl.classList.add('active');
                } else {
                    bitEl.classList.remove('active');
                }
            }
        }
    }

    const timeFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    const dateFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'long', day: 'numeric', month: 'short' });
    let lastDateDisplay = '';

    function updateClock() {
        const now = new Date();
        
        // Format time strictly to Mexico City (Puebla) timezone
        const parts = timeFormatter.formatToParts(now);
        
        let hour = 0, minute = 0, second = 0;
        for (const part of parts) {
            if (part.type === 'hour') hour = parseInt(part.value, 10);
            else if (part.type === 'minute') minute = parseInt(part.value, 10);
            else if (part.type === 'second') second = parseInt(part.value, 10);
        }
        
        // Update Aligned Binary LEDs (6 bits for all rows)
        setBits('binary-hours', hour, 6);
        setBits('binary-minutes', minute, 6);
        setBits('binary-seconds', second, 6);
        
        // Update Digital Text Display (if present)
        if (timeEl) {
            timeEl.textContent = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
        }
        
        // Clean English Date Display: "Monday 19 Oct" (update DOM only when date changes)
        if (dateEl) {
            const dateParts = dateFormatter.formatToParts(now);
            let wDay = '', mDay = '', mMonth = '';
            for (const p of dateParts) {
                if (p.type === 'weekday') wDay = p.value;
                if (p.type === 'day') mDay = p.value;
                if (p.type === 'month') mMonth = p.value;
            }
            const formattedDate = `${wDay} ${mDay} ${mMonth}`;
            if (formattedDate !== lastDateDisplay) {
                lastDateDisplay = formattedDate;
                dateEl.textContent = formattedDate;
            }
        }
    }
    
    // Drift-free Epoch Rescheduler (Self-aligning to exact millisecond boundary)
    let clockTimeoutId = null;
    function tickClock() {
        if (!document.hidden) {
            updateClock();
        }
        const nowMs = Date.now();
        const nextDelay = document.hidden ? 5000 : Math.max(25, 1000 - (nowMs % 1000));
        clockTimeoutId = setTimeout(tickClock, nextDelay);
    }

    // Android Lock Screen / Tab Suspend Wakeup Listeners
    function forceWakeupSync() {
        if (clockTimeoutId) clearTimeout(clockTimeoutId);
        tickClock();
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) forceWakeupSync();
    });
    window.addEventListener('focus', forceWakeupSync);
    window.addEventListener('pageshow', forceWakeupSync);

    tickClock();
}

// ==========================================
// OPEN-METEO WEATHER ENGINE (CDMX - San Simón Culhuacán)
// Latitude: 19.3383, Longitude: -99.1058
// 100% Free, No Key, Rain probability for next 1-2 hours
// ==========================================
function initWeather() {
    const tempEl = document.getElementById('weather-temp');
    const humEl = document.getElementById('weather-humidity');
    const rainEl = document.getElementById('weather-rain');
    if (!tempEl) return;

    const CACHE_KEY = 'vromlix_weather_cdmx_cache';
    const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

    function renderWeather(data) {
        if (!data) return;
        const temp = Math.round(data.temperature);
        const hum = Math.round(data.humidity);
        const rainProb = Math.round(data.rainProbNext1_2h);

        if (tempEl) tempEl.textContent = `${temp}°C`;
        if (humEl) humEl.textContent = `💧 ${hum}%`;
        if (rainEl) {
            rainEl.textContent = `☔ ${rainProb}%`;
            if (rainProb >= 40) {
                rainEl.className = 'weather-rain rain-warning';
                rainEl.title = `Alerta: Alta probabilidad de lluvia (${rainProb}%) en CDMX para las siguientes 1-2 horas`;
            } else {
                rainEl.className = 'weather-rain rain-safe';
                rainEl.title = `Baja probabilidad de lluvia (${rainProb}%) en CDMX para las siguientes 1-2 horas`;
            }
        }
    }

    // Load cached first
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
            renderWeather(cached.data);
        }
    } catch(e) {}

    function fetchWeather() {
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=19.3383&longitude=-99.1058&current=temperature_2m,relative_humidity_2m&hourly=precipitation_probability&timezone=America%2FMexico_City&forecast_hours=3';
        fetch(url)
            .then(res => res.json())
            .then(resData => {
                if (resData && resData.current) {
                    const curTemp = resData.current.temperature_2m;
                    const curHum = resData.current.relative_humidity_2m;
                    const hourlyRain = (resData.hourly && resData.hourly.precipitation_probability) || [];
                    const prob1 = hourlyRain[0] !== undefined ? hourlyRain[0] : 0;
                    const prob2 = hourlyRain[1] !== undefined ? hourlyRain[1] : prob1;
                    const maxProb = Math.max(prob1, prob2);

                    const weatherPayload = {
                        temperature: curTemp,
                        humidity: curHum,
                        rainProbNext1_2h: maxProb
                    };

                    localStorage.setItem(CACHE_KEY, JSON.stringify({
                        timestamp: Date.now(),
                        data: weatherPayload
                    }));

                    renderWeather(weatherPayload);
                }
            })
            .catch(err => {
                console.log("Open-Meteo no disponible en este momento:", err);
            });
    }

    fetchWeather();
    setInterval(fetchWeather, CACHE_TTL);

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
            if (!cached || (Date.now() - cached.timestamp >= CACHE_TTL)) {
                fetchWeather();
            }
        }
    });
}

// ==========================================
// WHITEBOARD / APUNTES RÁPIDOS
// ==========================================
function initWhiteboard() {
    const area = document.getElementById('whiteboard-area');
    if (!area) return;
    const status = document.getElementById('save-status');
    
    // Load existing notes
    fetch('/api/whiteboard')
        .then(res => res.json())
        .then(data => {
            if (data.text && area) area.value = data.text;
        })
        .catch(err => console.error("Error cargando notas rápidas:", err));

    // Debounced Auto-save (saves 750ms after typing stops)
    const saveNotes = debounce(() => {
        if (!status || !area) return;
        status.textContent = 'Guardando...';
        status.className = 'status-indicator saving';
        
        fetch('/api/whiteboard', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: area.value })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                status.textContent = 'Guardado';
                status.className = 'status-indicator saved';
            } else {
                status.textContent = 'Error';
                status.className = 'status-indicator error';
            }
        })
        .catch(err => {
            console.error("Error guardando notas:", err);
            status.textContent = 'Error';
            status.className = 'status-indicator error';
        });
    }, 750);

    area.addEventListener('input', saveNotes);
}

// ==========================================
// TASKS ENGINE (PIZARRÓN SEMANAL DE 4 CAMPOS, ORDEN CRONOLÓGICO Y ALERTAS VISUALES)
// ==========================================
function initTasks() {
    let tasksState = {
        today: [],
        weekly: {
            lunes: [], martes: [], miercoles: [], jueves: [], viernes: [], sabado: [], domingo: [], antigravity: []
        }
    };

    // Modal elements
    const taskModal = document.getElementById("task-modal");
    const modalCategory = document.getElementById("modal-task-category");
    const modalTitle = document.getElementById("modal-task-title");
    const modalTimeInput = document.getElementById("modal-task-time-input");
    const modalTitleInput = document.getElementById("modal-task-title-input");
    const modalDetailsInput = document.getElementById("modal-task-details-input");
    const modalActionsInput = document.getElementById("modal-task-actions-input");
    const closeModalBtn = document.getElementById("close-task-modal-btn");
    const saveModalBtn = document.getElementById("save-modal-task-btn");
    const deleteModalBtn = document.getElementById("delete-modal-task-btn");

    let currentEditingLocation = { day: null, index: null };
    let pendingEditProject = null; // { catId: string, projectRef: object }

    // Days mapping to match Date.getDay() (Sunday is 0, Monday is 1, etc.)
    const daysOfWeek = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

    function openTaskModal(day, index) {
        currentEditingLocation = { day, index };
        const taskObj = tasksState.weekly[day] ? tasksState.weekly[day][index] : null;
        if (!taskObj) return;

        if (modalCategory) modalCategory.textContent = day === "antigravity" ? "Proyecto / Meta" : day.toUpperCase();
        if (modalTitle) modalTitle.textContent = taskObj.title || "Detalle del Pendiente";
        
        if (modalTimeInput) modalTimeInput.value = taskObj.time || "";
        if (modalTitleInput) modalTitleInput.value = taskObj.title || taskObj.text || "";
        if (modalDetailsInput) modalDetailsInput.value = taskObj.details || "";
        if (modalActionsInput) modalActionsInput.value = taskObj.action_items || "";
        
        if (taskModal) {
            taskModal.classList.remove("hidden");
            // Auto focus for immediate typing
            setTimeout(() => {
                if (day === "antigravity") {
                    if (modalDetailsInput && !modalDetailsInput.value) {
                        modalDetailsInput.focus();
                    } else if (modalActionsInput && !modalActionsInput.value) {
                        modalActionsInput.focus();
                    } else if (modalTitleInput) {
                        modalTitleInput.focus();
                    }
                } else {
                    if (modalTitleInput) modalTitleInput.focus();
                }
            }, 60);
        }
    }

    function closeTaskModal() {
        if (taskModal) taskModal.classList.add("hidden");
        currentEditingLocation = { day: null, index: null };
    }

    if (closeModalBtn) closeModalBtn.addEventListener("click", closeTaskModal);
    
    // Close modal on outside click (anywhere outside .modal-card)
    let isMouseDownInsideModalCard = false;
    if (taskModal) {
        taskModal.addEventListener("mousedown", (e) => {
            isMouseDownInsideModalCard = !!e.target.closest(".modal-card");
        });
        taskModal.addEventListener("click", (e) => {
            if (!isMouseDownInsideModalCard && (e.target === taskModal || !e.target.closest(".modal-card"))) {
                closeTaskModal();
            }
            isMouseDownInsideModalCard = false;
        });

        // Ctrl+Enter or Cmd+Enter to save modal
        taskModal.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                if (saveModalBtn) saveModalBtn.click();
            }
        });
    }

    // Escape key closes modal immediately
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            if (taskModal && !taskModal.classList.contains("hidden")) {
                closeTaskModal();
            }
        }
    });

    if (saveModalBtn) {
        saveModalBtn.addEventListener("click", () => {
            const { day, index } = currentEditingLocation;
            if (tasksState.weekly[day] && tasksState.weekly[day][index]) {
                const item = tasksState.weekly[day][index];
                item.time = modalTimeInput ? modalTimeInput.value.trim() : "";
                item.title = modalTitleInput ? modalTitleInput.value.trim() : "";
                item.details = modalDetailsInput ? modalDetailsInput.value.trim() : "";
                item.action_items = modalActionsInput ? modalActionsInput.value.trim() : "";
            }
            saveTasks();
            renderWeeklyTasks();
            closeTaskModal();
            showToast("Pendiente actualizado", "success");
        });
    }

    if (deleteModalBtn) {
        deleteModalBtn.addEventListener("click", () => {
            const { day, index } = currentEditingLocation;
            if (tasksState.weekly[day] && tasksState.weekly[day][index]) {
                tasksState.weekly[day].splice(index, 1);
            }
            saveTasks();
            renderWeeklyTasks();
            closeTaskModal();
            showToast("Pendiente eliminado", "success");
        });
    }

    // Save tasks state to API and LocalStorage (Two-Way Sync)
    function saveTasks() {
        try {
            localStorage.setItem('vromlix_tasks', JSON.stringify(tasksState));
        } catch(e) { console.error("Error guardando tareas en LocalStorage:", e); }

        fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(tasksState)
        })
        .then(res => res.json())
        .then(data => {
            console.log("Tareas sincronizadas exitosamente con servidor local.");
        })
        .catch(err => {
            console.log("Servidor local no alcanzable, tareas guardadas localmente en celular.");
        });
    }

    // Load tasks with LocalStorage + Server + INITIAL_DASHBOARD_DATA fallback
    function loadTasks() {
        const localSaved = localStorage.getItem('vromlix_tasks');
        if (localSaved) {
            try {
                tasksState = JSON.parse(localSaved);
                renderWeeklyTasks();
            } catch(e) {}
        }

        fetch("/api/tasks")
            .then(res => res.json())
            .then(data => {
                if (data && data.weekly) {
                    tasksState = data;
                    localStorage.setItem('vromlix_tasks', JSON.stringify(tasksState));
                    renderWeeklyTasks();
                }
            })
            .catch(err => {
                if (!localSaved && window.INITIAL_DASHBOARD_DATA && window.INITIAL_DASHBOARD_DATA.tasks) {
                    tasksState = window.INITIAL_DASHBOARD_DATA.tasks;
                    renderWeeklyTasks();
                }
            });
    }

    // Helper to sort tasks chronologically by time
    function sortTasksByTime(taskList) {
        return taskList.sort((a, b) => {
            const timeA = a.time || "";
            const timeB = b.time || "";
            if (!timeA && !timeB) return 0;
            if (!timeA) return 1;
            if (!timeB) return -1;
            return timeA.localeCompare(timeB);
        });
    }

    // WEEKLY TASKS (GOOGLE CALENDAR STYLE + 4 FIELDS + TODAY HIGHLIGHT + ACTION ALERTS)
    function renderWeeklyTasks() {
        const todayDayName = daysOfWeek[new Date().getDay()];
        const columns = document.querySelectorAll(".weekly-column");

        columns.forEach(col => {
            const day = col.getAttribute("data-day");
            const listEl = col.querySelector(".weekly-task-list");
            const inputEl = col.querySelector(".weekly-input");
            
            // Highlight today column
            if (day === todayDayName) {
                col.classList.add("is-today");
                const titleEl = col.querySelector(".column-title");
                if (titleEl && !titleEl.querySelector(".today-badge")) {
                    const badge = document.createElement("span");
                    badge.className = "today-badge";
                    badge.textContent = "HOY";
                    titleEl.appendChild(badge);
                }
            } else {
                col.classList.remove("is-today");
                const badge = col.querySelector(".today-badge");
                if (badge) badge.remove();
            }

            if (!listEl) return;
            listEl.innerHTML = "";
            
            let dayTasks = tasksState.weekly[day] || [];
            
            // Ensure legacy text items migrate to 4-field schema cleanly
            dayTasks = dayTasks.map(t => {
                if (typeof t === "string") return { time: "", title: t, details: "", action_items: "", completed: false };
                if (!t.title && t.text) {
                    // Extract HH:MM if text starts with "10:30 — Title"
                    const match = t.text.match(/^(\d{1,2}:\d{2})\s*[—\-]\s*(.*)$/);
                    if (match) {
                        t.time = match[1];
                        t.title = match[2];
                    } else {
                        t.title = t.text;
                    }
                }
                if (!t.action_items) t.action_items = "";
                return t;
            });

            // Sort chronologically by time
            sortTasksByTime(dayTasks);
            tasksState.weekly[day] = dayTasks;

            dayTasks.forEach((task, idx) => {
                const hasActions = task.action_items && task.action_items.trim() !== "" && !task.completed;
                const item = document.createElement("div");
                item.className = `weekly-task-item ${task.completed ? "completed" : ""} ${hasActions ? "has-pending-actions" : ""}`;
                
                const content = document.createElement("div");
                content.className = "weekly-task-content";
                
                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.className = "task-checkbox";
                checkbox.checked = !!task.completed;
                checkbox.addEventListener("click", (e) => {
                    e.stopPropagation();
                    tasksState.weekly[day][idx].completed = !tasksState.weekly[day][idx].completed;
                    renderWeeklyTasks();
                    saveTasks();
                });
                
                const mainInfo = document.createElement("div");
                mainInfo.className = "weekly-task-main";

                const txt = document.createElement("span");
                txt.className = "weekly-task-text";
                const displayTitle = task.time ? `${task.time} — ${task.title || ""}` : (task.title || "");
                txt.textContent = displayTitle;
                mainInfo.appendChild(txt);

                // Meta row for Action Items badge or detail icon
                if (hasActions) {
                    const metaRow = document.createElement("div");
                    metaRow.className = "weekly-task-metarow";
                    const alertBadge = document.createElement("span");
                    alertBadge.className = "action-alert-badge";
                    alertBadge.title = "Tiene pendientes o tareas a realizar";
                    alertBadge.innerHTML = `⚡ Pendiente`;
                    metaRow.appendChild(alertBadge);
                    mainInfo.appendChild(metaRow);
                } else if (task.details && task.details.trim() !== "") {
                    const metaRow = document.createElement("div");
                    metaRow.className = "weekly-task-metarow";
                    const detailBadge = document.createElement("span");
                    detailBadge.className = "task-detail-icon";
                    detailBadge.title = "Tiene detalles (clic para ver)";
                    detailBadge.textContent = "📝 ver";
                    metaRow.appendChild(detailBadge);
                    mainInfo.appendChild(metaRow);
                }

                content.appendChild(checkbox);
                content.appendChild(mainInfo);
                item.appendChild(content);

                // Open modal on click
                item.addEventListener("click", (e) => {
                    if (e.target.classList.contains("task-checkbox") || e.target.classList.contains("weekly-task-delete")) return;
                    openTaskModal(day, idx);
                });
                
                // Delete Button
                const del = document.createElement("span");
                del.className = "weekly-task-delete";
                del.textContent = "×";
                del.addEventListener("click", (e) => {
                    e.stopPropagation();
                    tasksState.weekly[day].splice(idx, 1);
                    renderWeeklyTasks();
                    saveTasks();
                });
                
                item.appendChild(del);
                listEl.appendChild(item);
            });
            
            if (inputEl) {
                inputEl.onkeydown = null;
                inputEl.onkeydown = (e) => {
                    if (e.key === "Enter" && inputEl.value.trim() !== "") {
                        if (!tasksState.weekly[day]) tasksState.weekly[day] = [];
                        
                        const inputVal = inputEl.value.trim();
                        let newTime = "";
                        let newTitle = inputVal;
                        
                        const match = inputVal.match(/^(\d{1,2}:\d{2})\s*[—\-]?\s*(.*)$/);
                        if (match) {
                            newTime = match[1];
                            newTitle = match[2] || inputVal;
                        }

                        tasksState.weekly[day].push({
                            time: newTime,
                            title: newTitle,
                            details: "",
                            action_items: "",
                            completed: false
                        });
                        inputEl.value = "";
                        renderWeeklyTasks();
                        saveTasks();
                    }
                };
            }
        });

        // Calculate weekly completion ratio
        let totalWTasks = 0;
        let completedWTasks = 0;
        Object.keys(tasksState.weekly).forEach(k => {
            if (k !== 'antigravity') {
                const arr = tasksState.weekly[k] || [];
                totalWTasks += arr.length;
                completedWTasks += arr.filter(t => t.completed).length;
            }
        });
        const progressPill = document.getElementById('weekly-tasks-progress-pill');
        if (progressPill) {
            const pct = totalWTasks > 0 ? Math.round((completedWTasks / totalWTasks) * 100) : 0;
            progressPill.textContent = `${completedWTasks}/${totalWTasks} (${pct}%)`;
        }

        renderProjects();
    }

    // Toggle para vista móvil del pizarrón (Solo Hoy vs Semana Completa)
    window.setWeeklyMobileView = function(mode) {
        const grid = document.querySelector('.weekly-grid');
        const btnAll = document.getElementById('btn-week-all');
        const btnToday = document.getElementById('btn-week-today');
        if (!grid) return;
        if (mode === 'today') {
            grid.classList.add('mobile-today-only');
            if (btnToday) btnToday.classList.add('active');
            if (btnAll) btnAll.classList.remove('active');
        } else {
            grid.classList.remove('mobile-today-only');
            if (btnAll) btnAll.classList.add('active');
            if (btnToday) btnToday.classList.remove('active');
        }
        localStorage.setItem('vromlix_weekly_mobile_mode', mode);
    };

    const savedWeeklyMode = localStorage.getItem('vromlix_weekly_mobile_mode') || 'all';
    window.setWeeklyMobileView(savedWeeklyMode);

    // ==========================================
    // BENTO PROJECTS DECK ENGINE (3 LAYERS: FOCUS, CATEGORIES & NEXT ACTION)
    // ==========================================
    let currentProjectScope = localStorage.getItem('vromlix_project_scope') || 'all'; // 'all' or 'focus'
    let currentProjectCat = localStorage.getItem('vromlix_project_cat') || 'all'; // 'all', 'negocios', 'carrera', 'tech', 'fe'

    function getProjectCategory(item) {
        if (item.category) return item.category;
        const t = (item.title || "").toLowerCase();
        if (t.includes("mera kirai") || t.includes("playera") || t.includes("publicidad") || t.includes("alma")) return "negocios";
        if (t.includes("nexo") || t.includes("postula") || t.includes("cv") || t.includes("empleo") || t.includes("kheri") || t.includes("incuba") || t.includes("prospec")) return "carrera";
        if (t.includes("obispo") || t.includes("stalin") || t.includes("isa") || t.includes("elder") || t.includes("apoyo") || t.includes("ministra") || t.includes("fe") || t.includes("barrio")) return "fe";
        return "tech";
    }

    function getCategoryMeta(cat) {
        switch(cat) {
            case "negocios":
                return { label: "🚀 Marcas & Difusión", class: "cat-biz" };
            case "carrera":
                return { label: "💼 Software & Nuevos Negocios", class: "cat-career" };
            case "fe":
                return { label: "🏛️ Personas, Hogar & Fe", class: "cat-faith" };
            case "tech":
            default:
                return { label: "🛠️ Sistemas & Ecosistema Tech", class: "cat-tech" };
        }
    }

    window.setProjectScope = function(scope) {
        currentProjectScope = scope;
        localStorage.setItem('vromlix_project_scope', scope);
        renderProjects();
    };

    window.setProjectCategory = function(cat) {
        currentProjectCat = cat;
        localStorage.setItem('vromlix_project_cat', cat);
        renderProjects();
    };

    window.quickAddProject = function() {
        const input = document.getElementById('new-project-input');
        const select = document.getElementById('new-project-cat-select');
        if (!input || !input.value.trim()) return;
        const title = input.value.trim();
        const cat = select ? select.value : 'tech';

        if (!tasksState.weekly.antigravity) tasksState.weekly.antigravity = [];
        tasksState.weekly.antigravity.unshift({
            time: "",
            title: title,
            details: "",
            action_items: "",
            completed: false,
            category: cat,
            is_focus: currentProjectScope === 'focus'
        });
        input.value = "";
        saveTasks();
        renderWeeklyTasks();
        showToast(`Proyecto "${title}" añadido con éxito`, 'success');
    };

    // ==========================================
    // QUICK CAPTURE INTELIGENTE (TEXTO)
    // ==========================================

    window.executeQuickCapture = function(rawText) {
        const input = document.getElementById('quick-capture-input');
        const text = (typeof rawText === 'string' ? rawText : (input ? input.value : "")).trim();
        if (!text) {
            if (input) input.focus();
            return;
        }

        const btnSend = document.getElementById('btn-quick-send');
        if (btnSend) {
            btnSend.disabled = true;
            btnSend.innerHTML = `<span>Procesando...</span>`;
        }

        fetch('/api/quick-capture', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text })
        })
        .then(res => res.json())
        .then(data => {
            if (btnSend) {
                btnSend.disabled = false;
                btnSend.innerHTML = `<span>Capturar</span><kbd>↵</kbd>`;
            }
            if (data.success) {
                if (input) input.value = '';
                if (data.tasks) {
                    tasksState = data.tasks;
                    try {
                        localStorage.setItem('vromlix_tasks', JSON.stringify(tasksState));
                    } catch(e) {}
                    renderWeeklyTasks();
                    renderProjects();
                }
                showToast(data.message || 'Pendiente registrado', 'success');
            } else {
                showToast(data.error || 'Error al capturar', 'danger');
            }
        })
        .catch(err => {
            console.error("Error en quick-capture:", err);
            if (btnSend) {
                btnSend.disabled = false;
                btnSend.innerHTML = `<span>Capturar</span><kbd>↵</kbd>`;
            }
            showToast('Error de red al registrar captura rápida', 'danger');
        });
    };

    function initQuickCaptureWidget() {
        const input = document.getElementById('quick-capture-input');
        const btnSend = document.getElementById('btn-quick-send');

        if (input && !input.dataset.bound) {
            input.dataset.bound = 'true';
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    window.executeQuickCapture();
                }
            });
        }

        if (btnSend && !btnSend.dataset.bound) {
            btnSend.dataset.bound = 'true';
            btnSend.addEventListener('click', () => {
                window.executeQuickCapture();
            });
        }

        // ── WIDGET FLOTANTE (FAB, MODAL HUD & ALT+N) ──────────
        const btnFab = document.getElementById('btn-floating-capture-fab');
        const modal = document.getElementById('floating-widget-modal');
        const btnClose = document.getElementById('btn-close-floating-widget');
        const floatingInput = document.getElementById('floating-widget-input');
        const floatingSend = document.getElementById('btn-floating-send');

        function toggleFloatingWidget(open) {
            if (!modal) return;
            const willOpen = open !== undefined ? open : modal.classList.contains('hidden');
            if (willOpen) {
                modal.classList.remove('hidden');
                setTimeout(() => { if (floatingInput) floatingInput.focus(); }, 50);
            } else {
                modal.classList.add('hidden');
            }
        }

        window.toggleFloatingQuickWidget = toggleFloatingWidget;

        if (btnFab && !btnFab.dataset.bound) {
            btnFab.dataset.bound = 'true';
            btnFab.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFloatingWidget();
            });
        }

        if (btnClose && !btnClose.dataset.bound) {
            btnClose.dataset.bound = 'true';
            btnClose.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleFloatingWidget(false);
            });
        }

        if (floatingSend && !floatingSend.dataset.bound) {
            floatingSend.dataset.bound = 'true';
            floatingSend.addEventListener('click', () => {
                const text = floatingInput ? floatingInput.value.trim() : "";
                if (text) {
                    window.executeQuickCapture(text);
                    if (floatingInput) floatingInput.value = '';
                    toggleFloatingWidget(false);
                }
            });
        }

        if (floatingInput && !floatingInput.dataset.bound) {
            floatingInput.dataset.bound = 'true';
            floatingInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    const text = floatingInput.value.trim();
                    if (text) {
                        window.executeQuickCapture(text);
                        floatingInput.value = '';
                        toggleFloatingWidget(false);
                    }
                } else if (e.key === 'Escape') {
                    toggleFloatingWidget(false);
                }
            });
        }

        // Global Alt+N shortcut to trigger Floating Quick Capture anywhere
        if (!window._floatingWidgetShortcutBound) {
            window._floatingWidgetShortcutBound = true;
            document.addEventListener('keydown', (e) => {
                if (e.altKey && (e.key === 'n' || e.key === 'N')) {
                    e.preventDefault();
                    toggleFloatingWidget();
                } else if (e.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
                    toggleFloatingWidget(false);
                }
            });
        }
    }

    // Llamar al inicializador de Quick Capture al cargar

    window.toggleExtraActions = function(index) {
        const el = document.getElementById(`proj-extra-${index}`);
        const btn = document.getElementById(`proj-btn-toggle-${index}`);
        if (!el) return;
        const isHidden = el.classList.toggle('hidden');
        if (btn) btn.textContent = isHidden ? btn.getAttribute('data-show-text') : 'Ocultar tareas ▴';
    };

    let mainNotesCache = [];
    let currentEditingMainNote = null;

    function isLocalDesktopMode() {
        const host = window.location.hostname;
        return (host === 'localhost' || host === '127.0.0.1') && window.innerWidth > 900;
    }

    function handleOpenMainNote(evt, note) {
        if (!note) return;
        if (isLocalDesktopMode() && note.vault_path && typeof window.openObsidianNote === 'function') {
            window.openObsidianNote(evt, note.vault_path);
            return;
        }
        window.openMainNoteModal(note);
    }

    async function loadMainNotes() {
        const savedNotes = localStorage.getItem('vromlix_main_notes');
        if (savedNotes && mainNotesCache.length === 0) {
            try {
                mainNotesCache = JSON.parse(savedNotes);
                renderProjects();
            } catch (e) {}
        }
        try {
            const res = await fetch('/api/main-notes');
            const data = await res.json();
            if (res.ok && data.success && Array.isArray(data.notes)) {
                mainNotesCache = data.notes;
                localStorage.setItem('vromlix_main_notes', JSON.stringify(mainNotesCache));
                renderProjects();
            }
        } catch (err) {
            console.warn('Usando caché local de notas Main:', err);
        }
    }

    async function saveMainNotePatch(patchPayload, toastMsg) {
        try {
            const res = await fetch('/api/main-notes/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(patchPayload)
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.error || 'Error guardando nota');
            mainNotesCache = data.notes || mainNotesCache;
            localStorage.setItem('vromlix_main_notes', JSON.stringify(mainNotesCache));
            renderProjects();
            if (toastMsg) showToast(toastMsg, 'success');
            return data.note;
        } catch (err) {
            showToast(`Error: ${err.message}`, 'error');
            return null;
        }
    }

    window.createMainObsidianNote = async function(titleOpt, catOpt) {
        const topInput = document.getElementById('main-new-note-input');
        const title = (typeof titleOpt === 'string' ? titleOpt : (topInput ? topInput.value : '')).trim();
        if (!title) {
            if (topInput) topInput.focus();
            return;
        }
        const category = catOpt || (currentProjectCat !== 'all' ? currentProjectCat : 'tech');
        const createdNote = await saveMainNotePatch({
            title,
            category,
            is_focus: currentProjectScope === 'focus'
        }, `Nota "${title}" creada en Obsidian`);
        if (topInput && typeof titleOpt !== 'string') topInput.value = '';
        if (createdNote) {
            handleOpenMainNote(null, createdNote);
        }
    };

    window.openMainNoteModal = function(note) {
        const modal = document.getElementById('main-note-modal');
        if (!modal || !note) return;
        currentEditingMainNote = note;
        const heading = document.getElementById('main-note-modal-heading');
        const tInput = document.getElementById('main-note-title-input');
        const cSelect = document.getElementById('main-note-cat-select');
        const bInput = document.getElementById('main-note-body-input');
        const openObsBtn = document.getElementById('open-obsidian-main-note-btn');
        if (heading) heading.textContent = note.title || 'Editar Nota';
        if (tInput) tInput.value = note.title || '';
        if (cSelect) cSelect.value = note.category || 'tech';
        if (bInput) bInput.value = note.body || '';
        if (openObsBtn) {
            openObsBtn.style.display = isLocalDesktopMode() && note.vault_path ? '' : 'none';
            openObsBtn.onclick = (e) => window.openObsidianNote(e, note.vault_path);
        }
        modal.classList.remove('hidden');
        setTimeout(() => { if (bInput) bInput.focus(); }, 60);
    };

    (function bindMainNoteModalEvents() {
        const modal = document.getElementById('main-note-modal');
        const closeBtn = document.getElementById('close-main-note-modal-btn');
        const saveBtn = document.getElementById('save-main-note-btn');
        const archiveBtn = document.getElementById('archive-main-note-btn');
        const deleteBtn = document.getElementById('delete-main-note-btn');
        if (!modal || modal.dataset.bound) return;
        modal.dataset.bound = 'true';

        const closeMainModal = () => {
            modal.classList.add('hidden');
            currentEditingMainNote = null;
        };
        if (closeBtn) closeBtn.addEventListener('click', closeMainModal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeMainModal();
        });
        if (saveBtn) {
            saveBtn.addEventListener('click', async () => {
                if (!currentEditingMainNote) return;
                const tInput = document.getElementById('main-note-title-input');
                const cSelect = document.getElementById('main-note-cat-select');
                const bInput = document.getElementById('main-note-body-input');
                const updated = await saveMainNotePatch({
                    slug: currentEditingMainNote.slug,
                    title: tInput ? tInput.value.trim() : currentEditingMainNote.title,
                    category: cSelect ? cSelect.value : currentEditingMainNote.category,
                    body: bInput ? bInput.value : currentEditingMainNote.body
                }, '✅ Nota guardada en Vault_Conocimiento/01_NOTAS_MAIN');
                if (updated) closeMainModal();
            });
        }
        async function removeMainNote(permanent) {
            if (!currentEditingMainNote) return;
            const confirmMsg = permanent
                ? `¿Eliminar PERMANENTEMENTE "${currentEditingMainNote.title}" de tu disco?`
                : `¿Mover "${currentEditingMainNote.title}" a 99_Archivo_Historico?`;
            if (!confirm(confirmMsg)) return;
            try {
                const res = await fetch('/api/main-notes/delete', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ slug: currentEditingMainNote.slug, permanent: !!permanent })
                });
                const data = await res.json();
                if (data.success) {
                    mainNotesCache = data.notes || [];
                    localStorage.setItem('vromlix_main_notes', JSON.stringify(mainNotesCache));
                    renderProjects();
                    closeMainModal();
                    showToast(permanent ? '🗑️ Nota eliminada' : '📦 Nota archivada en Obsidian', 'success');
                }
            } catch (err) {
                showToast(`Error: ${err.message}`, 'error');
            }
        }
        if (archiveBtn) archiveBtn.addEventListener('click', () => removeMainNote(false));
        if (deleteBtn) deleteBtn.addEventListener('click', () => removeMainNote(true));
    })();

    function renderProjects() {
        initQuickCaptureWidget();
        const grid = document.getElementById("projects-bento-grid");
        if (!grid) return;
        grid.innerHTML = "";

        const allProjects = mainNotesCache.length > 0
            ? mainNotesCache
            : (tasksState.weekly.antigravity || []).map(p => ({ ...p, body: p.action_items || p.details || '', preview: p.details || p.action_items || '' }));

        // Update counters
        const totalCount = allProjects.length;
        const focusCount = allProjects.filter(p => p.is_focus && !p.completed).length;

        const totalCounterEl = document.getElementById("projects-total-counter");
        if (totalCounterEl) totalCounterEl.textContent = `${totalCount} notas`;

        const countAllEl = document.getElementById("count-proj-all");
        if (countAllEl) countAllEl.textContent = totalCount;

        const countFocusEl = document.getElementById("count-proj-focus");
        if (countFocusEl) countFocusEl.textContent = focusCount;

        // Update scope buttons state
        document.querySelectorAll(".proj-scope-btn").forEach(btn => {
            btn.classList.toggle("active", (btn.id === `btn-proj-scope-${currentProjectScope}`));
        });

        // Update category pills state
        document.querySelectorAll(".proj-cat-pill").forEach(pill => {
            pill.classList.toggle("active", pill.getAttribute("data-cat") === currentProjectCat);
        });

        // Define 4 Macro-Area Categories
        const CATEGORIES = [
            { id: "negocios", label: "Marcas & Difusión", icon: "🚀", class: "cat-biz", placeholder: "+ Nueva nota en Marcas..." },
            { id: "carrera", label: "Software & Nuevos Negocios", icon: "💼", class: "cat-career", placeholder: "+ Nueva nota en Software..." },
            { id: "tech", label: "Sistemas & Ecosistema Tech", icon: "🛠️", class: "cat-tech", placeholder: "+ Nueva nota en Tech..." },
            { id: "fe", label: "Personas, Hogar & Fe", icon: "🏛️", class: "cat-faith", placeholder: "+ Nueva nota en Personas..." }
        ];

        // Categories to display based on pill filter
        const visibleCategories = currentProjectCat === "all" 
            ? CATEGORIES 
            : CATEGORIES.filter(c => c.id === currentProjectCat);

        visibleCategories.forEach(cat => {
            // Get projects for this category
            const catProjects = allProjects
                .map((proj, origIdx) => ({ proj, origIdx }))
                .filter(({ proj }) => getProjectCategory(proj) === cat.id);

            // Separate into Micro-States (Opción A)
            const focusProjects = catProjects.filter(({ proj }) => proj.is_focus && !proj.completed);
            const reserveProjects = catProjects.filter(({ proj }) => !proj.is_focus && !proj.completed);
            const completedProjects = catProjects.filter(({ proj }) => proj.completed);

            // Sort each group alphabetically
            focusProjects.sort((a, b) => (a.proj.title || "").localeCompare(b.proj.title || ""));
            reserveProjects.sort((a, b) => (a.proj.title || "").localeCompare(b.proj.title || ""));
            completedProjects.sort((a, b) => (a.proj.title || "").localeCompare(b.proj.title || ""));

            // Build Column Container
            const col = document.createElement("div");
            col.className = `project-category-column ${cat.class}`;

            // Column Header
            const colHeader = document.createElement("div");
            colHeader.className = "proj-col-header";
            const badgeText = currentProjectScope === 'focus' 
                ? `${focusProjects.length}` 
                : (focusProjects.length > 0 ? `⭐ ${focusProjects.length} / ${catProjects.length}` : `${catProjects.length}`);
            colHeader.innerHTML = `
                <div class="proj-col-title-group">
                    <span class="proj-col-icon">${cat.icon}</span>
                    <h3 class="proj-col-title">${cat.label}</h3>
                </div>
                <span class="proj-col-badge">${badgeText}</span>
            `;
            col.appendChild(colHeader);

            // Cards List
            const cardsList = document.createElement("div");
            cardsList.className = "proj-col-cards-list";

            if (currentProjectScope === "focus") {
                // Focus Only View
                if (focusProjects.length === 0) {
                    const emptyMsg = document.createElement("div");
                    emptyMsg.className = "proj-col-empty";
                    emptyMsg.textContent = "Sin proyectos en foco aquí";
                    cardsList.appendChild(emptyMsg);
                } else {
                    focusProjects.forEach(({ proj, origIdx }) => {
                        const card = createProjectCard(proj, origIdx);
                        cardsList.appendChild(card);
                    });
                }
            } else {
                // Opción A: Macro-Áreas con Micro-Estados (En Marcha vs En Reserva)

                // 1. SECCIÓN: EN MARCHA / FOCO SEMANAL
                const focusHeader = document.createElement("div");
                focusHeader.className = "proj-subgroup-header";
                focusHeader.innerHTML = `
                    <div class="proj-subgroup-title-group">
                        <span class="subgroup-dot focus-dot"></span>
                        <span>En Marcha / Foco (${focusProjects.length})</span>
                    </div>
                `;
                cardsList.appendChild(focusHeader);

                if (focusProjects.length > 0) {
                    focusProjects.forEach(({ proj, origIdx }) => {
                        const card = createProjectCard(proj, origIdx);
                        cardsList.appendChild(card);
                    });
                } else {
                    const emptyDrop = document.createElement("div");
                    emptyDrop.className = "proj-focus-empty-drop";
                    emptyDrop.innerHTML = `<span>☆ Toca la estrella de un proyecto abajo para activarlo en marcha</span>`;
                    cardsList.appendChild(emptyDrop);
                }

                // 2. SECCIÓN: EN RESERVA / INCUBACIÓN
                if (reserveProjects.length > 0) {
                    const reserveHeader = document.createElement("div");
                    reserveHeader.className = "proj-subgroup-header";
                    reserveHeader.innerHTML = `
                        <div class="proj-subgroup-title-group">
                            <span class="subgroup-dot reserve-dot"></span>
                            <span>En Reserva (${reserveProjects.length})</span>
                        </div>
                    `;
                    cardsList.appendChild(reserveHeader);

                    reserveProjects.forEach(({ proj, origIdx }) => {
                        const strip = createCompactProjectStrip(proj, origIdx, cat);
                        cardsList.appendChild(strip);
                    });
                }

                // 3. SECCIÓN: COMPLETADOS (colapsada)
                if (completedProjects.length > 0) {
                    const compDetails = document.createElement("details");
                    compDetails.className = "proj-completed-details";
                    compDetails.innerHTML = `<summary>✓ Completados (${completedProjects.length})</summary>`;
                    const compList = document.createElement("div");
                    compList.className = "proj-completed-list";
                    completedProjects.forEach(({ proj, origIdx }) => {
                        const strip = createCompactProjectStrip(proj, origIdx, cat);
                        compList.appendChild(strip);
                    });
                    compDetails.appendChild(compList);
                    cardsList.appendChild(compDetails);
                }

                // Si toda la columna está completamente vacía
                if (catProjects.length === 0) {
                    cardsList.innerHTML = "";
                    const emptyMsg = document.createElement("div");
                    emptyMsg.className = "proj-col-empty";
                    emptyMsg.textContent = "Sin proyectos aún en esta área";
                    cardsList.appendChild(emptyMsg);
                }
            }
            col.appendChild(cardsList);

            // Inline Quick Add at bottom of column
            const quickAddBox = document.createElement("div");
            quickAddBox.className = "proj-col-quick-add";
            const quickInput = document.createElement("input");
            quickInput.type = "text";
            quickInput.className = "proj-col-input";
            quickInput.id = `proj-col-input-${cat.id}`;
            quickInput.placeholder = cat.placeholder;

            // If user just created a project in this column, keep focus and prompt for Enter
            if (pendingEditProject && pendingEditProject.catId === cat.id) {
                quickInput.classList.add("awaiting-edit-enter");
                quickInput.placeholder = "↵ Presiona Enter para abrir y editar detalles...";
                setTimeout(() => {
                    const el = document.getElementById(`proj-col-input-${cat.id}`);
                    if (el) el.focus();
                }, 40);
            }

            quickInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    const title = quickInput.value.trim();
                    if (title !== "") {
                        e.preventDefault();
                        quickInput.value = "";
                        window.createMainObsidianNote(title, cat.id);
                    }
                }
            });
            quickAddBox.appendChild(quickInput);
            col.appendChild(quickAddBox);

            grid.appendChild(col);
        });
    }

    function createProjectCard(proj, origIdx) {
        const cat = getProjectCategory(proj);
        const catMeta = getCategoryMeta(cat);

        const card = document.createElement("div");
        card.className = `project-bento-card ${catMeta.class} ${proj.completed ? "completed" : ""} ${proj.is_focus ? "is-focus" : ""}`;
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `Abrir nota ${proj.title || ''} en Obsidian`);
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                if (e.target === card || e.target.classList.contains("proj-card-title") || e.target.classList.contains("proj-card-body")) {
                    e.preventDefault();
                    handleOpenMainNote(e, proj);
                }
            }
        });

        const cardHeader = document.createElement("div");
        cardHeader.className = "proj-card-header";

        const tag = document.createElement("span");
        tag.className = `proj-cat-tag ${catMeta.class}`;
        tag.textContent = catMeta.label;

        const headerActions = document.createElement("div");
        headerActions.className = "proj-header-actions";

        const starBtn = document.createElement("button");
        starBtn.className = `btn-proj-star ${proj.is_focus ? "active" : ""}`;
        starBtn.title = proj.is_focus ? "Quitar de Foco" : "Marcar como Foco ⭐";
        starBtn.innerHTML = proj.is_focus ? "⭐" : "☆";
        starBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) {
                saveMainNotePatch({ slug: proj.slug, is_focus: !proj.is_focus }, !proj.is_focus ? `"${proj.title}" en Foco ⭐` : `Quitado del Foco`);
            }
        });

        const editBtn = document.createElement("button");
        editBtn.className = "btn-compact-edit";
        editBtn.title = "Editar aquí (web/móvil)";
        editBtn.textContent = "✏️";
        editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) window.openMainNoteModal(proj);
            else openTaskModal("antigravity", origIdx);
        });

        headerActions.appendChild(starBtn);
        headerActions.appendChild(editBtn);
        cardHeader.appendChild(tag);
        cardHeader.appendChild(headerActions);
        card.appendChild(cardHeader);

        const cardBody = document.createElement("div");
        cardBody.className = "proj-card-body";

        const titleRow = document.createElement("div");
        titleRow.className = "proj-title-row";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "task-checkbox";
        chk.checked = !!proj.completed;
        chk.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) {
                saveMainNotePatch({ slug: proj.slug, completed: !proj.completed });
            }
        });

        const titleText = document.createElement("h3");
        titleText.className = "proj-card-title";
        titleText.textContent = proj.title || "Sin Título";

        titleRow.appendChild(chk);
        titleRow.appendChild(titleText);
        cardBody.appendChild(titleRow);

        const snippet = (proj.preview || proj.details || "").trim();
        if (snippet) {
            const detailsP = document.createElement("p");
            detailsP.className = "proj-card-details";
            detailsP.style.marginTop = "4px";
            detailsP.textContent = snippet.length > 140 ? snippet.slice(0, 140) + "…" : snippet;
            cardBody.appendChild(detailsP);
        }

        card.appendChild(cardBody);
        card.addEventListener("click", (e) => {
            if (e.target.closest("button") || e.target.classList.contains("task-checkbox")) return;
            handleOpenMainNote(e, proj);
        });

        return card;
    }

    function createCompactProjectStrip(proj, origIdx, cat) {
        const strip = document.createElement("div");
        strip.className = `proj-compact-strip ${proj.completed ? "completed" : ""}`;
        strip.tabIndex = 0;
        strip.setAttribute("role", "button");
        strip.setAttribute("aria-label", `Abrir nota ${proj.title || ''} en Obsidian`);
        strip.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                if (e.target === strip || e.target.classList.contains("compact-title") || e.target.classList.contains("compact-left")) {
                    e.preventDefault();
                    handleOpenMainNote(e, proj);
                }
            }
        });

        const leftBox = document.createElement("div");
        leftBox.className = "compact-left";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "task-checkbox";
        chk.checked = !!proj.completed;
        chk.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) {
                saveMainNotePatch({ slug: proj.slug, completed: !proj.completed });
            }
        });

        const dot = document.createElement("span");
        dot.className = `compact-dot ${cat.class}`;

        const titleSpan = document.createElement("span");
        titleSpan.className = "compact-title";
        titleSpan.textContent = proj.title || "Sin título";

        leftBox.appendChild(chk);
        leftBox.appendChild(dot);
        leftBox.appendChild(titleSpan);

        const rightBox = document.createElement("div");
        rightBox.className = "compact-right";

        const starBtn = document.createElement("button");
        starBtn.className = `btn-compact-star ${proj.is_focus ? "active" : ""}`;
        starBtn.title = proj.is_focus ? "Quitar de Foco" : "Poner en Foco ⭐";
        starBtn.textContent = proj.is_focus ? "⭐" : "☆";
        starBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) {
                saveMainNotePatch({ slug: proj.slug, is_focus: !proj.is_focus }, !proj.is_focus ? `"${proj.title}" en Foco ⭐` : `Quitado del Foco`);
            }
        });

        const editBtn = document.createElement("button");
        editBtn.className = "btn-compact-edit";
        editBtn.title = "Editar aquí (web/móvil)";
        editBtn.textContent = "✏️";
        editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (proj.slug) window.openMainNoteModal(proj);
            else openTaskModal("antigravity", origIdx);
        });

        rightBox.appendChild(starBtn);
        rightBox.appendChild(editBtn);

        strip.appendChild(leftBox);
        strip.appendChild(rightBox);

        strip.addEventListener("click", (e) => {
            if (e.target.closest("button") || e.target.classList.contains("task-checkbox")) return;
            handleOpenMainNote(e, proj);
        });

        return strip;
    }

    const newProjInput = document.getElementById("new-project-input");
    if (newProjInput) {
        newProjInput.onkeydown = (e) => {
            if (e.key === "Enter") {
                window.quickAddProject();
            }
        };
    }

    loadTasks();
    loadMainNotes();
}

// ==========================================
// ORACIONES SUD (CLICK TO COPY)
// ==========================================
function initPrayers() {
    const container = document.getElementById('prayers-list');
    const searchInput = document.getElementById('prayer-search');
    let prayersList = [];

    function renderPrayers(filter = '') {
        container.innerHTML = '';
        const filtered = prayersList.filter(p => p.title.toLowerCase().includes(filter.toLowerCase()));
        
        if (filtered.length === 0) {
            container.innerHTML = '<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 10px;">Ninguna oración coincide con la búsqueda.</div>';
            return;
        }

        filtered.forEach((prayer, idx) => {
            const card = document.createElement('div');
            card.className = 'prayer-group-card';
            card.style.cssText = 'padding: 0; overflow: hidden; border-radius: 12px; margin-bottom: 12px;';

            const header = document.createElement('div');
            header.style.cssText = 'padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; background: hsla(230, 20%, 15%, 0.4); transition: background 0.2s;';
            header.innerHTML = `
                <span style="font-size: 0.95rem; font-weight: 600; color: hsl(220, 15%, 95%);">${prayer.title}</span>
                <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.3s; color: hsl(220, 10%, 50%);"><polyline points="6 9 12 15 18 9"></polyline></svg>
            `;

            const body = document.createElement('div');
            body.className = 'card-body';
            body.style.cssText = 'max-height: 0; overflow: hidden; transition: max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1); background: hsla(230, 20%, 10%, 0.2);';

            const content = document.createElement('div');
            content.style.cssText = 'padding: 16px; border-top: 1px solid hsla(0, 0%, 100%, 0.03);';

            if (prayer.body.includes('###')) {
                const parts = prayer.body.split(/###\s+/);
                parts.forEach(part => {
                    const lines = part.trim().split('\n');
                    const subTitle = lines[0].trim();
                    const subBody = lines.slice(1).join('\n').trim();
                    
                    if (subTitle && subBody) {
                        const subDetails = document.createElement('details');
                        subDetails.style.cssText = 'margin-bottom: 10px; border: 1px solid var(--border-color); border-radius: 8px; padding: 10px; background: hsla(230, 20%, 12%, 0.4);';
                        
                        const subSummary = document.createElement('summary');
                        subSummary.style.cssText = 'font-weight: 600; font-size: 0.9rem; color: var(--accent-primary); cursor: pointer; outline: none; margin-bottom: 6px;';
                        subSummary.textContent = subTitle;
                        
                        const subContent = document.createElement('div');
                        subContent.style.cssText = 'margin-top: 8px; font-size: 0.88rem; color: hsl(220, 10%, 90%); line-height: 1.5; white-space: pre-wrap;';
                        subContent.textContent = subBody;

                        const actionsRow = document.createElement('div');
                        actionsRow.style.cssText = 'margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center;';

                        const copyBtn = document.createElement('button');
                        copyBtn.className = 'btn-copy';
                        copyBtn.style.cssText = 'padding: 6px 12px; font-size: 0.8rem; display: flex; align-items: center; gap: 6px; border: 1px solid var(--border-color); border-radius: 6px; background: rgba(255,255,255,0.03); color: white; cursor: pointer;';
                        copyBtn.innerHTML = `
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                            <span>Copiar</span>
                        `;
                        copyBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(subBody)
                                .then(() => {
                                    copyBtn.classList.add('copied');
                                    copyBtn.style.borderColor = 'var(--accent-success)';
                                    copyBtn.style.background = 'hsla(145, 80%, 45%, 0.15)';
                                    showToast(`Copiado: "${prayer.title} - ${subTitle}"`);
                                    setTimeout(() => {
                                        copyBtn.classList.remove('copied');
                                        copyBtn.style.borderColor = '';
                                        copyBtn.style.background = '';
                                    }, 2000);
                                });
                        });

                        const pulpitoBtn = document.createElement('button');
                        pulpitoBtn.className = 'btn-copy';
                        pulpitoBtn.style.cssText = 'padding: 6px 12px; font-size: 0.8rem; display: flex; align-items: center; gap: 6px; border: 1px solid var(--accent-primary); border-radius: 6px; background: rgba(56, 189, 248, 0.1); color: var(--accent-primary); cursor: pointer;';
                        pulpitoBtn.innerHTML = `<span>📖 Modo Púlpito</span>`;
                        pulpitoBtn.title = 'Abrir en pantalla completa OLED para lectura solemne';
                        pulpitoBtn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            if (typeof window.openPulpitoGeneral === 'function') {
                                window.openPulpitoGeneral(`${prayer.title} — ${subTitle}`, subBody, '', 'Oración SUD • Púlpito');
                            }
                        });

                        actionsRow.appendChild(copyBtn);
                        actionsRow.appendChild(pulpitoBtn);
                        subContent.appendChild(actionsRow);
                        subDetails.appendChild(subSummary);
                        subDetails.appendChild(subContent);
                        content.appendChild(subDetails);
                    }
                });
            } else {
                const singleContent = document.createElement('div');
                singleContent.style.cssText = 'font-size: 0.88rem; color: hsl(220, 10%, 90%); line-height: 1.5; white-space: pre-wrap;';
                singleContent.textContent = prayer.body;

                const actionsRow = document.createElement('div');
                actionsRow.style.cssText = 'margin-top: 10px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center;';

                const copyBtn = document.createElement('button');
                copyBtn.className = 'btn-copy';
                copyBtn.style.cssText = 'padding: 6px 12px; font-size: 0.8rem; display: flex; align-items: center; gap: 6px; border: 1px solid var(--border-color); border-radius: 6px; background: rgba(255,255,255,0.03); color: white; cursor: pointer;';
                copyBtn.innerHTML = `
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                    <span>Copiar</span>
                `;
                copyBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(prayer.body)
                        .then(() => {
                            copyBtn.classList.add('copied');
                            copyBtn.style.borderColor = 'var(--accent-success)';
                            copyBtn.style.background = 'hsla(145, 80%, 45%, 0.15)';
                            showToast(`Copiado: "${prayer.title}"`);
                            setTimeout(() => {
                                copyBtn.classList.remove('copied');
                                copyBtn.style.borderColor = '';
                                copyBtn.style.background = '';
                            }, 2000);
                        });
                });

                const pulpitoBtn = document.createElement('button');
                pulpitoBtn.className = 'btn-copy';
                pulpitoBtn.style.cssText = 'padding: 6px 12px; font-size: 0.8rem; display: flex; align-items: center; gap: 6px; border: 1px solid var(--accent-primary); border-radius: 6px; background: rgba(56, 189, 248, 0.1); color: var(--accent-primary); cursor: pointer;';
                pulpitoBtn.innerHTML = `<span>📖 Modo Púlpito</span>`;
                pulpitoBtn.title = 'Abrir en pantalla completa OLED para lectura solemne';
                pulpitoBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (typeof window.openPulpitoGeneral === 'function') {
                        window.openPulpitoGeneral(prayer.title, prayer.body, '', 'Oración SUD • Púlpito');
                    }
                });

                actionsRow.appendChild(copyBtn);
                actionsRow.appendChild(pulpitoBtn);
                singleContent.appendChild(actionsRow);
                content.appendChild(singleContent);
            }

            body.appendChild(content);
            card.appendChild(header);
            card.appendChild(body);
            container.appendChild(card);

            header.addEventListener('click', () => {
                const chevron = header.querySelector('.chevron');
                const isExpanded = card.classList.toggle('expanded');
                
                if (isExpanded) {
                    chevron.style.transform = 'rotate(180deg)';
                    chevron.style.color = 'var(--accent-primary)';
                    body.style.maxHeight = body.scrollHeight + "px";
                    
                    const onTransitionEnd = () => {
                        if (card.classList.contains('expanded')) {
                            body.style.maxHeight = 'none';
                        }
                        body.removeEventListener('transitionend', onTransitionEnd);
                    };
                    body.addEventListener('transitionend', onTransitionEnd);
                } else {
                    body.style.maxHeight = body.scrollHeight + "px";
                    body.offsetHeight; 
                    chevron.style.transform = '';
                    chevron.style.color = '';
                    body.style.maxHeight = '0';
                }
            });
        });
    }

    fetch('/api/prayers')
        .then(res => res.json())
        .then(data => {
            prayersList = data.prayers || [];
            prayersList.sort((a, b) => {
                const aTitle = a.title.toLowerCase();
                const bTitle = b.title.toLowerCase();
                const aIsGuide = aTitle.includes('guía') || aTitle.includes('guia');
                const bIsGuide = bTitle.includes('guía') || bTitle.includes('guia');
                
                if (aIsGuide && !bIsGuide) return -1;
                if (!aIsGuide && bIsGuide) return 1;
                return 0;
            });
            renderPrayers();
        })
        .catch(err => {
            console.warn("API de oraciones no disponible, usando respaldo PWA:", err);
            if (window.INITIAL_DASHBOARD_DATA && window.INITIAL_DASHBOARD_DATA.prayers) {
                prayersList = window.INITIAL_DASHBOARD_DATA.prayers;
                renderPrayers();
            } else {
                container.innerHTML = '<div style="color: var(--accent-danger); font-size: 0.85rem; padding: 10px;">Error al cargar las oraciones desde oraciones.md</div>';
            }
        });

    searchInput.addEventListener('input', (e) => {
        renderPrayers(e.target.value);
    });
}

// ==========================================
// MEDIA (MOVIES & SERIES, QUICK IMDb & HISTORY)
// ==========================================
function showMediaToast(message, actions = [], duration = 5500) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast success ${actions.length ? 'has-actions' : ''}`;

    const icon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`;
    const msgSpan = document.createElement('span');
    msgSpan.textContent = message;

    toast.innerHTML = icon;
    toast.appendChild(msgSpan);

    let timerId = null;
    const closeToast = () => {
        if (timerId) clearTimeout(timerId);
        toast.style.animation = 'slideIn 0.3s reverse ease-in forwards';
        setTimeout(() => toast.remove(), 300);
    };

    if (actions.length) {
        const group = document.createElement('span');
        group.className = 'toast-action-group';
        actions.forEach(act => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'toast-action-btn';
            btn.textContent = act.label;
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof act.onClick === 'function') {
                    act.onClick(closeToast);
                }
            });
            group.appendChild(btn);
        });
        toast.appendChild(group);
    }

    container.appendChild(toast);
    timerId = setTimeout(closeToast, duration);
}

function initMedia() {
    const moviesContainer = document.getElementById('movies-container');
    const seriesContainer = document.getElementById('series-container');
    const historyContainer = document.getElementById('history-container');
    const tabButtons = document.querySelectorAll('#view-multimedia .tab-btn');
    const tabPanels = document.querySelectorAll('#view-multimedia .tab-panel');

    const showRecentCheckbox = document.getElementById('show-recent-checkbox');
    const toggleHiddenBtn = document.getElementById('toggle-hidden-media-btn');
    const moviesFilterContainer = document.getElementById('movies-filter-container');
    const scoreFilterSelect = document.getElementById('media-score-filter');

    const smartInput = document.getElementById('media-smart-input');
    const smartClear = document.getElementById('media-smart-clear');
    const smartPanel = document.getElementById('media-smart-panel');
    const historyFilterChips = document.querySelectorAll('.media-history-chip');

    const editModal = document.getElementById('media-edit-modal');
    const closeEditModalBtn = document.getElementById('close-media-modal-btn');
    const cancelEditModalBtn = document.getElementById('cancel-media-modal-btn');
    const saveEditModalBtn = document.getElementById('save-media-modal-btn');
    const modalBadge = document.getElementById('media-modal-badge');
    const modalTitle = document.getElementById('media-modal-title');
    const modalMovieIntentsWrap = document.getElementById('media-modal-movie-intents');
    const modalMoviePills = document.querySelectorAll('#media-modal-movie-intents .media-intent-pill');
    const modalSeriesIntentsWrap = document.getElementById('media-modal-series-intents');
    const modalSeriesPills = document.querySelectorAll('#media-modal-series-intents .media-intent-pill');
    const modalIntentHint = document.getElementById('media-modal-intent-hint');
    const modalStatus = document.getElementById('media-modal-status');
    const modalRawStatusWrap = document.getElementById('media-modal-rawstatus-wrap');
    const modalSeriesRow = document.getElementById('media-modal-series-row');
    const modalTotalSeasons = document.getElementById('media-modal-total-seasons');
    const modalSeason = document.getElementById('media-modal-season');
    const modalEpisode = document.getElementById('media-modal-episode');
    const modalDateLabel = document.getElementById('media-modal-date-label');
    const modalDate = document.getElementById('media-modal-date');
    const modalDatePills = document.querySelectorAll('#media-edit-modal .media-date-pill');
    const modalReleaseSatPill = document.getElementById('media-modal-release-sat-pill');
    const modalNotes = document.getElementById('media-modal-notes');
    const modalFuture = document.getElementById('media-modal-future');
    const modalShowStatusWrap = document.getElementById('media-modal-showstatus-wrap');
    const modalShowStatus = document.getElementById('media-modal-showstatus');
    const modalAdvanced = document.getElementById('media-modal-advanced');

    const confirmModal = document.getElementById('media-confirm-modal');
    const confirmText = document.getElementById('media-confirm-text');
    const closeConfirmBtn = document.getElementById('close-media-confirm-btn');
    const cancelConfirmBtn = document.getElementById('cancel-media-confirm-btn');
    const otherDateConfirmBtn = document.getElementById('other-date-media-confirm-btn');
    const releaseSatConfirmBtn = document.getElementById('release-sat-media-confirm-btn');
    const yesterdayConfirmBtn = document.getElementById('yesterday-media-confirm-btn');
    const okConfirmBtn = document.getElementById('ok-media-confirm-btn');

    const legacyAutoHidden = [
        'The Odyssey',
        'Yellow Letters',
        'Fatherland',
        'Fjord',
        'Horizon: An American Saga - Chapter 2',
        'Salvation'
    ];
    let hiddenTitles = JSON.parse(localStorage.getItem('hiddenMediaTitles') || '[]');
    if (!Array.isArray(hiddenTitles)) hiddenTitles = [];
    if (!localStorage.getItem('mediaLegacyHiddenCleanedV1')) {
        hiddenTitles = hiddenTitles.filter(t => !legacyAutoHidden.includes(t));
        localStorage.setItem('hiddenMediaTitles', JSON.stringify(hiddenTitles));
        localStorage.setItem('mediaLegacyHiddenCleanedV1', '1');
    }

    let showHidden = false;
    let showRecent = localStorage.getItem('showRecent') === 'true';
    let historyFilter = 'all';
    let searchQuery = '';
    let canWriteMedia = false;
    let mediaData = { movies: [], series: [], history: [] };
    let currentEditItem = null;
    let currentSuggestedSatDate = null;
    let datePresetNull = false;
    let currentMovieStatus = 'Unstarted';
    let currentSeriesIntent = 'unstarted';
    let advancedStatusTouched = false;
    let smartCheckSeq = 0;
    const suggestedReleaseSatCache = new Map();

    function getLocalISODate(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function extractAllImdbIds(text) {
        const matches = String(text || '').match(/tt\d{5,12}/g) || [];
        return [...new Set(matches)];
    }

    function getDisplayTitleHTML(item) {
        const title = item['Official Title'] || 'Título Desconocido';
        const rawSpanish = (item['Spanish Title'] || '').trim();
        return (rawSpanish && rawSpanish !== title)
            ? `${escapeHTML(title)} <span style="font-size: 0.78rem; font-weight: normal; opacity: 0.85; color: var(--accent-secondary);">(${escapeHTML(rawSpanish)})</span>`
            : escapeHTML(title);
    }

    function normalizeSearchStr(str) {
        return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    const COUNTRY_ALIASES = {
        mexico: 'mx', mexicana: 'mx', mexicano: 'mx', mexicanas: 'mx', mexicanos: 'mx',
        alemania: 'de', alemana: 'de', aleman: 'de', alemanas: 'de', alemanes: 'de',
        espana: 'es', espanola: 'es', espanol: 'es', espanolas: 'es', espanoles: 'es',
        francia: 'fr', francesa: 'fr', frances: 'fr', francesas: 'fr', franceses: 'fr',
        italia: 'it', italiana: 'it', italiano: 'it', italianas: 'it', italianos: 'it',
        japon: 'jp', japonesa: 'jp', japones: 'jp', japonesas: 'jp', japoneses: 'jp',
        corea: 'kr', coreana: 'kr', coreano: 'kr', coreanas: 'kr', coreanos: 'kr',
        'reino unido': 'gb', britanica: 'gb', britanico: 'gb', inglesa: 'gb', ingles: 'gb',
        'estados unidos': 'us', eeuu: 'us', usa: 'us', estadounidense: 'us',
        china: 'cn', chino: 'cn', rusia: 'ru', rusa: 'ru', ruso: 'ru',
        iran: 'ir', irani: 'ir', turquia: 'tr', turca: 'tr', turco: 'tr',
        canada: 'ca', canadiense: 'ca', brasil: 'br', brasilena: 'br', brasileno: 'br',
        argentina: 'ar', argentino: 'ar', colombia: 'co', colombiana: 'co',
        irlanda: 'ie', irlandesa: 'ie', libano: 'lb', libanesa: 'lb', palestina: 'ps',
        india: 'in', suecia: 'se', sueca: 'se', noruega: 'no', dinamarca: 'dk', danesa: 'dk'
    };
    const AMBIGUOUS_TWO_LETTER_CODES = new Set(['de', 'el', 'la', 'en', 'es', 'it', 'al', 'no', 'un', 'lo', 'se', 'su', 'me', 'te', 'si', 'ar', 'co', 'in']);

    function matchesSearch(item, q) {
        if (!q) return true;
        const low = normalizeSearchStr(q).trim();
        if (!low) return true;

        const countryTokens = normalizeSearchStr(item['Country'])
            .split(/[\s,]+/)
            .filter(Boolean);

        // Búsqueda explícita por país (ej. "alemania", "mexicana", "pais:de") o código no ambiguo (ej. "mx", "kr")
        let aliasCode = COUNTRY_ALIASES[low] || null;
        if (!aliasCode && low.startsWith('pais:')) {
            const pVal = low.slice(5).trim();
            aliasCode = COUNTRY_ALIASES[pVal] || pVal;
        }
        if (aliasCode && countryTokens.includes(aliasCode)) {
            return true;
        }
        if (low.length === 2 && !AMBIGUOUS_TWO_LETTER_CODES.has(low) && countryTokens.includes(low)) {
            return true;
        }

        // Solo buscar dentro del enlace/código IMDb si el usuario escribió un ID "tt..." o URL IMDb
        const isImdbQuery = /^tt\d+$/i.test(low) || low.includes('imdb.com');
        const fields = [
            item['Official Title'],
            item['Spanish Title'],
            item['Genres'],
            item['Directors'],
            item['Actors'],
            item['Plot Summary'],
            item['Release Year']
        ];
        if (isImdbQuery) {
            fields.push(item['IMDb Link'], item['imdb_id']);
        }
        const hay = fields.map(normalizeSearchStr).join(' ');
        return hay.includes(low);
    }

    if (showRecentCheckbox) {
        showRecentCheckbox.checked = showRecent;
        showRecentCheckbox.addEventListener('change', (e) => {
            showRecent = e.target.checked;
            localStorage.setItem('showRecent', showRecent);
            renderMedia();
        });
    }

    if (scoreFilterSelect) {
        scoreFilterSelect.addEventListener('change', () => renderMedia());
    }

    if (toggleHiddenBtn) {
        toggleHiddenBtn.addEventListener('click', () => {
            showHidden = !showHidden;
            toggleHiddenBtn.classList.toggle('active', showHidden);
            toggleHiddenBtn.textContent = showHidden ? 'Ocultar Ocultos' : 'Mostrar Ocultos';
            renderMedia();
        });
    }

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetEl = document.getElementById(targetId);
            if (targetEl) targetEl.classList.add('active');

            if (moviesFilterContainer) {
                moviesFilterContainer.style.display = (targetId === 'tab-movies') ? 'flex' : 'none';
            }
            if (scoreFilterSelect) {
                scoreFilterSelect.style.display = (targetId === 'tab-history') ? 'none' : '';
            }
            if (toggleHiddenBtn) {
                toggleHiddenBtn.style.display = (targetId === 'tab-history') ? 'none' : '';
            }
            if (!extractAllImdbIds(smartInput ? smartInput.value : '').length && searchQuery) {
                renderSearchMatchesPanel(searchQuery);
            }
        });
    });

    historyFilterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            historyFilterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            historyFilter = chip.getAttribute('data-history-filter') || 'all';
            renderHistory(mediaData.history);
        });
    });

    if (moviesFilterContainer) {
        moviesFilterContainer.style.display = 'flex';
    }

    function fetchMedia() {
        return fetch('/api/movies')
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    moviesContainer.innerHTML = `<div style="color: var(--accent-warning); font-size: 0.85rem; grid-column: 1/-1;">${escapeHTML(data.error)}</div>`;
                    seriesContainer.innerHTML = `<div style="color: var(--accent-warning); font-size: 0.85rem; grid-column: 1/-1;">${escapeHTML(data.error)}</div>`;
                    return;
                }
                canWriteMedia = true;
                mediaData = {
                    movies: data.movies || [],
                    series: data.series || [],
                    history: data.history || []
                };
                renderMedia();
            })
            .catch(err => {
                console.warn("API de multimedia no disponible, usando respaldo PWA:", err);
                canWriteMedia = false;
                if (window.INITIAL_DASHBOARD_DATA && (window.INITIAL_DASHBOARD_DATA.movies || window.INITIAL_DASHBOARD_DATA.series)) {
                    mediaData = {
                        movies: window.INITIAL_DASHBOARD_DATA.movies || [],
                        series: window.INITIAL_DASHBOARD_DATA.series || [],
                        history: window.INITIAL_DASHBOARD_DATA.history || []
                    };
                    renderMedia();
                } else {
                    moviesContainer.innerHTML = '<div style="color: var(--accent-danger); font-size: 0.85rem; grid-column: 1/-1;">Error al consultar base de datos de películas.</div>';
                }
            });
    }

    function toggleHideTitle(title) {
        const idx = hiddenTitles.indexOf(title);
        if (idx > -1) {
            hiddenTitles.splice(idx, 1);
            showToast(`"${title}" ahora es visible.`);
        } else {
            hiddenTitles.push(title);
            showToast(`"${title}" se ha ocultado del tablero.`);
        }
        localStorage.setItem('hiddenMediaTitles', JSON.stringify(hiddenTitles));
        renderMedia();
    }

    function copyMediaTitle(text) {
        const fallbackCopy = () => {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            try {
                const ok = document.execCommand('copy');
                document.body.removeChild(ta);
                if (ok) showToast(`Título copiado: "${text}"`);
                else showToast('Error al copiar título', 'error');
            } catch (e) {
                document.body.removeChild(ta);
                showToast('Error al copiar título', 'error');
            }
        };

        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                showToast(`Título copiado: "${text}"`);
            }).catch(() => fallbackCopy());
        } else {
            fallbackCopy();
        }
    }

    function postMediaUpdate(payload) {
        return fetch('/api/movies/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).then(r => r.json());
    }

    function postMediaAdd(payload) {
        return fetch('/api/movies/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        }).then(r => r.json());
    }

    let pendingConfirmItem = null;
    let pendingSuggestedSatDate = null;

    function formatShortSpanishDate(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${d.getDate()} ${months[d.getMonth()]}`;
    }

    function formatShortSpanishISO(isoStr) {
        if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return '';
        const [y, m, d] = isoStr.split('-').map(Number);
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${d} ${months[m - 1]} ${String(y).slice(2)}`;
    }

    function fetchSuggestedReleaseSat(item) {
        if (!item || !item.imdb_id) return Promise.resolve(null);
        if (suggestedReleaseSatCache.has(item.imdb_id)) {
            return Promise.resolve(suggestedReleaseSatCache.get(item.imdb_id));
        }
        return fetch('/api/movies/suggested-date', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                imdb_id: item.imdb_id,
                imdb_link: item['IMDb Link'] || '',
                release_date: item['Release Date'] || ''
            })
        })
            .then(r => r.json())
            .then(res => {
                if (res && res.success && res.suggested_date) {
                    suggestedReleaseSatCache.set(item.imdb_id, res);
                    return res;
                }
                return null;
            })
            .catch(() => null);
    }

    function closeConfirmModal() {
        if (confirmModal) confirmModal.classList.add('hidden');
        pendingConfirmItem = null;
        pendingSuggestedSatDate = null;
    }

    function commitMarkWatched(item, dateMode = 'today') {
        if (!canWriteMedia) {
            showToast('Disponible solo con el servidor local encendido.', 'error');
            return;
        }
        const title = item['Official Title'] || 'Título';
        const link = item['IMDb Link'] || '';
        postMediaUpdate({
            imdb_link: link,
            imdb_id: item.imdb_id,
            action: 'mark_watched',
            completion_date: dateMode
        }).then(res => {
            if (!res.success) {
                showToast(res.error || 'No se pudo actualizar', 'error');
                return;
            }
            const prevState = res.previous_state;
            fetchMedia();
            const savedDate = (res.item && res.item['Completion Date']) || '';
            const labelDate = dateMode === 'yesterday'
                ? 'ayer'
                : (dateMode === 'today' ? 'hoy' : `el ${formatShortSpanishISO(savedDate) || savedDate}`);
            showMediaToast(`Vista ${labelDate}: "${title}"`, [
                {
                    label: 'Deshacer',
                    onClick: (closeToast) => {
                        postMediaUpdate({
                            imdb_link: link,
                            imdb_id: item.imdb_id,
                            action: 'restore',
                            previous_state: prevState
                        }).then(r2 => {
                            if (r2.success) {
                                fetchMedia();
                                closeToast();
                                showToast(`Restaurado: "${title}"`);
                            }
                        });
                    }
                }
            ]);
        }).catch(() => showToast('Error de conexión al guardar.', 'error'));
    }

    function handleQuickWatched(item) {
        if (!canWriteMedia) {
            showToast('Disponible solo con el servidor local encendido.', 'error');
            return;
        }
        if (!confirmModal || !confirmText) {
            commitMarkWatched(item, 'today');
            return;
        }
        pendingConfirmItem = item;
        pendingSuggestedSatDate = null;
        const display = item['Spanish Title'] && item['Spanish Title'] !== item['Official Title']
            ? `${item['Official Title']} (${item['Spanish Title']})`
            : (item['Official Title'] || 'Título');
        confirmText.textContent = `¿Quieres marcar que viste "${display}" hoy (${formatShortSpanishDate(0)})?`;
        if (yesterdayConfirmBtn) yesterdayConfirmBtn.textContent = `Ayer (${formatShortSpanishDate(-1)})`;
        if (okConfirmBtn) okConfirmBtn.textContent = `Sí, hoy (${formatShortSpanishDate(0)})`;
        if (releaseSatConfirmBtn) {
            const isSeries = (item['Media Category'] === 'Series');
            releaseSatConfirmBtn.style.display = isSeries ? 'none' : '';
            releaseSatConfirmBtn.textContent = 'Estreno +7d (Sáb)';
            releaseSatConfirmBtn.title = 'Estreno en México + 7 días → siguiente sábado';
            if (!isSeries) {
                fetchSuggestedReleaseSat(item).then(res => {
                    if (!pendingConfirmItem || pendingConfirmItem.imdb_id !== item.imdb_id) return;
                    if (res && res.suggested_date) {
                        pendingSuggestedSatDate = res.suggested_date;
                        releaseSatConfirmBtn.textContent = `Sáb ${formatShortSpanishISO(res.suggested_date)}`;
                        releaseSatConfirmBtn.title = `Estreno ${res.region}: ${res.base_release_date} + 7d → Sábado ${res.suggested_date}`;
                    }
                });
            }
        }
        confirmModal.classList.remove('hidden');
    }

    if (closeConfirmBtn) closeConfirmBtn.addEventListener('click', closeConfirmModal);
    if (cancelConfirmBtn) cancelConfirmBtn.addEventListener('click', closeConfirmModal);
    if (confirmModal) {
        confirmModal.addEventListener('click', (e) => {
            if (e.target === confirmModal) closeConfirmModal();
        });
    }
    if (okConfirmBtn) {
        okConfirmBtn.addEventListener('click', () => {
            const item = pendingConfirmItem;
            closeConfirmModal();
            if (item) commitMarkWatched(item, 'today');
        });
    }
    if (yesterdayConfirmBtn) {
        yesterdayConfirmBtn.addEventListener('click', () => {
            const item = pendingConfirmItem;
            closeConfirmModal();
            if (item) commitMarkWatched(item, 'yesterday');
        });
    }
    if (releaseSatConfirmBtn) {
        releaseSatConfirmBtn.addEventListener('click', () => {
            const item = pendingConfirmItem;
            const dMode = pendingSuggestedSatDate || 'mx_release_sat';
            closeConfirmModal();
            if (item) commitMarkWatched(item, dMode);
        });
    }
    if (otherDateConfirmBtn) {
        otherDateConfirmBtn.addEventListener('click', () => {
            const item = pendingConfirmItem;
            closeConfirmModal();
            if (item) {
                openEditModal({ ...item, 'Watch Status': 'Completed' });
            }
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && confirmModal && !confirmModal.classList.contains('hidden')) {
            closeConfirmModal();
        }
    });

    // ==========================================
    // MODAL COMPACTO DE EDICIÓN
    // ==========================================
    function syncDatePills() {
        const val = modalDate ? modalDate.value : '';
        const today = getLocalISODate(0);
        const yesterday = getLocalISODate(-1);
        modalDatePills.forEach(pill => {
            const p = pill.getAttribute('data-date-preset');
            const isActive = (p === 'today' && !datePresetNull && val === today)
                || (p === 'yesterday' && !datePresetNull && val === yesterday)
                || (p === 'release_sat' && !datePresetNull && currentSuggestedSatDate && val === currentSuggestedSatDate)
                || (p === 'null' && datePresetNull);
            pill.classList.toggle('active', isActive);
        });
    }

    function computeDerivedSeriesPreview() {
        if (!currentEditItem || currentEditItem['Media Category'] !== 'Series') {
            return { status: 'Unstarted', hint: '' };
        }
        const prevStatus = currentEditItem['Watch Status'] || 'Unstarted';
        const prevS = parseInt(currentEditItem['Current Season'] ?? 0, 10) || 0;
        const prevE = parseInt(currentEditItem['Current Episode'] ?? 0, 10) || 0;
        const totS = parseInt(currentEditItem['Total Seasons'] ?? 0, 10) || 0;
        const sVal = parseInt((modalSeason && modalSeason.value) || '0', 10) || 0;
        const eVal = parseInt((modalEpisode && modalEpisode.value) || '0', 10) || 0;
        const showSt = (modalShowStatus && modalShowStatus.value) || currentEditItem['Show Status'] || 'Returning Series';

        if (advancedStatusTouched && modalStatus) {
            const manualLabels = {
                'Unstarted': 'Para ver (Series, 0×0)',
                'Watching': 'Viendo ahora (Series)',
                'On Hold': 'Pausada (Series)',
                'Up to Date': 'Al día semanal (Historial)',
                'Awaiting Season': 'Esperando temporada (Historial)',
                'Completed': 'Terminada (Historial)'
            };
            return {
                status: modalStatus.value,
                hint: `Modo avanzado: se guardará como ${manualLabels[modalStatus.value] || modalStatus.value}.`
            };
        }

        if (currentSeriesIntent === 'unstarted' || sVal <= 0 || eVal <= 0) {
            return {
                status: 'Unstarted',
                hint: 'Quedará en Series como Sin empezar (T0 E0).'
            };
        }

        if (currentSeriesIntent === 'in_progress') {
            const progressChanged = (sVal !== prevS || eVal !== prevE);
            if (prevStatus === 'On Hold' && !progressChanged) {
                return {
                    status: 'On Hold',
                    hint: 'Se mantiene Pausada en Series (si cambias T/E pasará a Viendo ahora).'
                };
            }
            return {
                status: 'Watching',
                hint: 'Pasará a Viendo ahora en la pestaña Series.'
            };
        }

        if (showSt === 'Ended' || showSt === 'Canceled') {
            if (totS > 0 && sVal < totS) {
                return {
                    status: 'Completed',
                    hint: `Serie finalizada (${totS} temp.) → pasará a Historial como Terminada (sube a T${totS} si ya la acabaste).`
                };
            }
            return {
                status: 'Completed',
                hint: 'Serie finalizada → pasará a Historial como Terminada.'
            };
        }

        if (totS > 0 && sVal < totS) {
            return {
                status: 'On Hold',
                hint: `En catálogo hay T${totS} disponible → quedará Pausada en Series (sube a T${totS} si ya la terminaste).`
            };
        }
        return {
            status: 'Awaiting Season',
            hint: 'En emisión → pasará a Historial (esperando nueva temporada).'
        };
    }

    function syncIntentUI(syncSelect = true) {
        if (!currentEditItem) return;
        const isSeries = (currentEditItem['Media Category'] === 'Series');
        if (!isSeries) {
            modalMoviePills.forEach(p => {
                p.classList.toggle('active', p.getAttribute('data-movie-status') === currentMovieStatus);
            });
            if (modalStatus) modalStatus.value = currentMovieStatus;
            return;
        }
        modalSeriesPills.forEach(p => {
            p.classList.toggle('active', p.getAttribute('data-series-intent') === currentSeriesIntent);
        });
        const preview = computeDerivedSeriesPreview();
        if (modalIntentHint) modalIntentHint.textContent = preview.hint;
        if (syncSelect && !advancedStatusTouched && modalStatus) {
            modalStatus.value = preview.status;
        }
    }

    function openEditModal(item) {
        if (!editModal) return;
        currentEditItem = item;
        advancedStatusTouched = false;
        const isSeries = (item['Media Category'] === 'Series');
        modalBadge.textContent = isSeries ? 'Serie' : 'Película';
        modalTitle.textContent = item['Official Title'] || 'Título';

        if (modalMovieIntentsWrap) modalMovieIntentsWrap.style.display = isSeries ? 'none' : 'block';
        if (modalSeriesIntentsWrap) modalSeriesIntentsWrap.style.display = isSeries ? 'block' : 'none';
        modalSeriesRow.style.display = isSeries ? 'grid' : 'none';
        modalShowStatusWrap.style.display = isSeries ? 'block' : 'none';
        if (modalRawStatusWrap) modalRawStatusWrap.style.display = isSeries ? 'block' : 'none';
        if (modalDateLabel) modalDateLabel.textContent = isSeries ? 'Última vez que la viste' : 'Fecha en que la viste';

        const ws = item['Watch Status'] || 'Unstarted';
        if (isSeries) {
            modalSeason.value = item['Current Season'] ?? 0;
            modalEpisode.value = item['Current Episode'] ?? 0;
            modalShowStatus.value = item['Show Status'] || 'Returning Series';
            if (modalTotalSeasons) {
                modalTotalSeasons.textContent = item['Total Seasons'] ? `(de ${item['Total Seasons']})` : '';
            }
            if (ws === 'Watching' || ws === 'On Hold') {
                currentSeriesIntent = 'in_progress';
            } else if (ws === 'Up to Date' || ws === 'Awaiting Season' || ws === 'Completed') {
                currentSeriesIntent = 'caught_up';
            } else {
                currentSeriesIntent = 'unstarted';
            }
        } else {
            currentMovieStatus = (ws === 'Completed') ? 'Completed' : 'Unstarted';
            if (modalTotalSeasons) modalTotalSeasons.textContent = '';
        }

        currentSuggestedSatDate = null;
        if (modalReleaseSatPill) {
            modalReleaseSatPill.style.display = isSeries ? 'none' : '';
            modalReleaseSatPill.textContent = 'Estreno +7d (Sáb)';
            modalReleaseSatPill.title = 'Estreno en México + 7 días → siguiente sábado';
            if (!isSeries) {
                fetchSuggestedReleaseSat(item).then(res => {
                    if (!currentEditItem || currentEditItem.imdb_id !== item.imdb_id) return;
                    if (res && res.suggested_date) {
                        currentSuggestedSatDate = res.suggested_date;
                        modalReleaseSatPill.textContent = `Sáb ${formatShortSpanishISO(res.suggested_date)}`;
                        modalReleaseSatPill.title = `Estreno ${res.region}: ${res.base_release_date} + 7d → Sábado ${res.suggested_date}`;
                        syncDatePills();
                    }
                });
            }
        }

        const cDate = (item['Completion Date'] || '').trim();
        if (cDate) {
            datePresetNull = false;
            modalDate.value = cDate;
        } else {
            datePresetNull = true;
            modalDate.value = '';
        }
        syncDatePills();

        modalNotes.value = item['Notas De Seguimiento'] || '';
        modalFuture.value = item['Future Release Info'] || '';
        if (modalStatus) modalStatus.value = ws;
        if (modalAdvanced) modalAdvanced.open = false;

        syncIntentUI(!isSeries);
        editModal.classList.remove('hidden');
    }

    function closeEditModal() {
        if (editModal) editModal.classList.add('hidden');
        currentEditItem = null;
    }

    if (closeEditModalBtn) closeEditModalBtn.addEventListener('click', closeEditModal);
    if (cancelEditModalBtn) cancelEditModalBtn.addEventListener('click', closeEditModal);
    if (editModal) {
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) closeEditModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editModal && !editModal.classList.contains('hidden')) {
            closeEditModal();
        }
    });

    modalMoviePills.forEach(pill => {
        pill.addEventListener('click', () => {
            currentMovieStatus = pill.getAttribute('data-movie-status') || 'Unstarted';
            if (currentMovieStatus === 'Completed' && datePresetNull) {
                datePresetNull = false;
                modalDate.value = getLocalISODate(0);
                syncDatePills();
            } else if (currentMovieStatus === 'Unstarted') {
                datePresetNull = true;
                modalDate.value = '';
                syncDatePills();
            }
            syncIntentUI(true);
        });
    });

    modalSeriesPills.forEach(pill => {
        pill.addEventListener('click', () => {
            if (!currentEditItem) return;
            currentSeriesIntent = pill.getAttribute('data-series-intent') || 'unstarted';
            advancedStatusTouched = false;
            if (currentSeriesIntent === 'unstarted') {
                modalSeason.value = 0;
                modalEpisode.value = 0;
                datePresetNull = true;
                modalDate.value = '';
                syncDatePills();
            } else if (currentSeriesIntent === 'in_progress') {
                if ((parseInt(modalSeason.value || '0', 10) || 0) <= 0) modalSeason.value = 1;
                if ((parseInt(modalEpisode.value || '0', 10) || 0) <= 0) modalEpisode.value = 1;
                if (datePresetNull) {
                    datePresetNull = false;
                    modalDate.value = getLocalISODate(0);
                    syncDatePills();
                }
            } else if (currentSeriesIntent === 'caught_up') {
                const totS = parseInt(currentEditItem['Total Seasons'] ?? 1, 10) || 1;
                if ((parseInt(modalSeason.value || '0', 10) || 0) <= 0) modalSeason.value = totS;
                if ((parseInt(modalEpisode.value || '0', 10) || 0) <= 0) modalEpisode.value = 1;
                if (datePresetNull) {
                    datePresetNull = false;
                    modalDate.value = getLocalISODate(0);
                    syncDatePills();
                }
            }
            syncIntentUI(true);
        });
    });

    function onSeriesProgressInput() {
        if (!currentEditItem || currentEditItem['Media Category'] !== 'Series') return;
        advancedStatusTouched = false;
        const sVal = parseInt(modalSeason.value || '0', 10) || 0;
        const eVal = parseInt(modalEpisode.value || '0', 10) || 0;
        if (sVal <= 0 || eVal <= 0) {
            currentSeriesIntent = 'unstarted';
        } else if (currentSeriesIntent === 'unstarted') {
            currentSeriesIntent = 'in_progress';
            if (datePresetNull) {
                datePresetNull = false;
                modalDate.value = getLocalISODate(0);
                syncDatePills();
            }
        }
        syncIntentUI(true);
    }

    if (modalSeason) modalSeason.addEventListener('input', onSeriesProgressInput);
    if (modalEpisode) modalEpisode.addEventListener('input', onSeriesProgressInput);
    if (modalShowStatus) {
        modalShowStatus.addEventListener('change', () => {
            syncIntentUI(true);
        });
    }
    if (modalStatus) {
        modalStatus.addEventListener('change', () => {
            advancedStatusTouched = true;
            const v = modalStatus.value;
            if (v === 'Unstarted') currentSeriesIntent = 'unstarted';
            else if (v === 'Watching' || v === 'On Hold') currentSeriesIntent = 'in_progress';
            else currentSeriesIntent = 'caught_up';
            syncIntentUI(false);
        });
    }

    modalDatePills.forEach(pill => {
        pill.addEventListener('click', () => {
            const p = pill.getAttribute('data-date-preset');
            if (p === 'today') {
                datePresetNull = false;
                modalDate.value = getLocalISODate(0);
            } else if (p === 'yesterday') {
                datePresetNull = false;
                modalDate.value = getLocalISODate(-1);
            } else if (p === 'release_sat') {
                if (currentSuggestedSatDate) {
                    datePresetNull = false;
                    modalDate.value = currentSuggestedSatDate;
                    syncDatePills();
                } else if (currentEditItem) {
                    fetchSuggestedReleaseSat(currentEditItem).then(res => {
                        if (res && res.suggested_date) {
                            currentSuggestedSatDate = res.suggested_date;
                            datePresetNull = false;
                            modalDate.value = res.suggested_date;
                            syncDatePills();
                        } else {
                            showToast('Sin fecha de estreno disponible', 'error');
                        }
                    });
                }
                return;
            } else if (p === 'null') {
                datePresetNull = true;
                modalDate.value = '';
            }
            syncDatePills();
        });
    });

    if (modalDate) {
        modalDate.addEventListener('input', () => {
            datePresetNull = !modalDate.value;
            syncDatePills();
        });
    }

    if (saveEditModalBtn) {
        saveEditModalBtn.addEventListener('click', () => {
            if (!currentEditItem || !canWriteMedia) return;
            const savedTitle = currentEditItem['Official Title'] || 'Título';
            const isSeries = (currentEditItem['Media Category'] === 'Series');
            const payload = {
                imdb_link: currentEditItem['IMDb Link'],
                imdb_id: currentEditItem.imdb_id,
                completion_date: datePresetNull ? 'NULL' : (modalDate.value || 'NULL'),
                notes: modalNotes.value,
                future_release_info: modalFuture.value
            };
            if (isSeries) {
                payload.season = parseInt(modalSeason.value || '0', 10) || 0;
                payload.episode = parseInt(modalEpisode.value || '0', 10) || 0;
                payload.show_status = modalShowStatus.value;
                if (advancedStatusTouched) {
                    payload.watch_status = modalStatus.value;
                } else {
                    payload.series_intent = currentSeriesIntent;
                }
            } else {
                payload.watch_status = currentMovieStatus;
            }
            saveEditModalBtn.disabled = true;
            saveEditModalBtn.textContent = 'Guardando...';
            postMediaUpdate(payload).then(res => {
                saveEditModalBtn.disabled = false;
                saveEditModalBtn.textContent = 'Guardar';
                if (!res.success) {
                    showToast(res.error || 'Error al guardar', 'error');
                    return;
                }
                closeEditModal();
                fetchMedia().then(() => {
                    if (smartInput && smartInput.value.trim()) {
                        handleSmartInput();
                    }
                });
                showToast(`Actualizado: "${savedTitle}"`);
            }).catch(() => {
                saveEditModalBtn.disabled = false;
                saveEditModalBtn.textContent = 'Guardar';
                showToast('Error de conexión', 'error');
            });
        });
    }

    // ==========================================
    // BARRA ÚNICA INTELIGENTE (IMDb + BÚSQUEDA)
    // ==========================================
    function clearSmartPanel() {
        if (!smartPanel) return;
        smartPanel.innerHTML = '';
        smartPanel.classList.add('hidden');
    }

    function findLocalByImdbId(tid) {
        const all = [...mediaData.movies, ...mediaData.series, ...mediaData.history];
        return all.find(item => (item.imdb_id || '') === tid || String(item['IMDb Link'] || '').includes(`/${tid}`));
    }

    function renderExistingImdbBanner(item) {
        if (!smartPanel) return;
        const title = item['Official Title'] || 'Título';
        const isSeries = item['Media Category'] === 'Series';
        const status = item['Watch Status'] || 'Unstarted';
        const cDate = item['Completion Date'] ? ` · ${item['Completion Date']}` : '';
        const prog = isSeries ? ` · T${item['Current Season'] ?? 0} E${item['Current Episode'] ?? 0}` : '';

        smartPanel.classList.remove('hidden');
        smartPanel.innerHTML = `
            <div class="media-smart-row">
                <div class="media-smart-info">
                    <span class="media-tag" style="background: rgba(56, 189, 248, 0.14); color: var(--accent-primary); border-color: rgba(56, 189, 248, 0.35);">Ya en catálogo</span>
                    <span class="media-smart-title">${getDisplayTitleHTML(item)}</span>
                    <span class="media-tag">${escapeHTML(status)}${escapeHTML(prog)}${escapeHTML(cDate)}</span>
                </div>
                <div class="media-smart-actions" id="smart-existing-actions"></div>
            </div>
        `;
        const actWrap = document.getElementById('smart-existing-actions');
        if (!actWrap || !canWriteMedia) return;

        if (!isSeries && status === 'Unstarted') {
            const bToday = document.createElement('button');
            bToday.className = 'media-pill-btn success';
            bToday.textContent = '✓ Vista';
            bToday.addEventListener('click', () => handleQuickWatched(item));
            actWrap.appendChild(bToday);
        }

        const bEdit = document.createElement('button');
        bEdit.className = 'media-pill-btn';
        bEdit.textContent = isSeries ? 'Actualizar T/E' : 'Editar';
        bEdit.addEventListener('click', () => openEditModal(item));
        actWrap.appendChild(bEdit);
    }

    function renderNewImdbPreview(tid, preview) {
        if (!smartPanel) return;
        const isSeries = preview['Media Category'] === 'Series';
        const score = preview['Vromlix Score'] != null ? ` · VS: ${preview['Vromlix Score']}` : '';
        const year = preview['Release Year'] ? ` (${escapeHTML(preview['Release Year'])})` : '';
        let selectedDateMode = 'today';

        smartPanel.classList.remove('hidden');
        smartPanel.innerHTML = `
            <div class="media-smart-row">
                <div class="media-smart-info">
                    <span class="media-tag">${isSeries ? 'Serie' : 'Película'}</span>
                    <span class="media-smart-title">${getDisplayTitleHTML(preview)}${year}</span>
                    <span class="media-tag">${escapeHTML((preview['Genres'] || '').split(',')[0] || 'Sin género')}${escapeHTML(score)}</span>
                </div>
                <div class="media-smart-actions">
                    <button type="button" class="media-pill-btn primary" id="smart-add-unstarted">+ Para ver</button>
                    <button type="button" class="media-pill-btn success" id="smart-add-watched">✓ Ya la vi</button>
                </div>
            </div>
            <div class="media-smart-row" style="font-size: 0.78rem; color: var(--text-muted);">
                <div class="media-smart-actions">
                    <span>Si ya la viste:</span>
                    <button type="button" class="media-pill-btn active" data-smart-date="today">Hoy</button>
                    <button type="button" class="media-pill-btn" data-smart-date="yesterday">Ayer</button>
                    <button type="button" class="media-pill-btn" data-smart-date="null">Sin fecha</button>
                    <input type="date" id="smart-custom-date" class="media-inline-date">
                </div>
                ${isSeries ? `
                <div class="media-smart-actions">
                    <label>T <input type="number" min="1" id="smart-series-s" class="media-inline-num" value="1"></label>
                    <label>E <input type="number" min="1" id="smart-series-e" class="media-inline-num" value="1"></label>
                </div>` : ''}
            </div>
        `;

        const customDateEl = document.getElementById('smart-custom-date');
        const dateBtns = smartPanel.querySelectorAll('[data-smart-date]');
        dateBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                selectedDateMode = btn.getAttribute('data-smart-date');
                if (customDateEl) customDateEl.value = '';
                dateBtns.forEach(b => b.classList.toggle('active', b === btn));
            });
        });
        if (customDateEl) {
            customDateEl.addEventListener('input', () => {
                if (customDateEl.value) {
                    selectedDateMode = customDateEl.value;
                    dateBtns.forEach(b => b.classList.remove('active'));
                }
            });
        }

        const btnUnstarted = document.getElementById('smart-add-unstarted');
        const btnWatched = document.getElementById('smart-add-watched');

        function submitNew(asWatched) {
            if (!canWriteMedia) return;
            btnUnstarted.disabled = true;
            btnWatched.disabled = true;
            const payload = {
                imdb_ids: [tid],
                category: preview['Media Category'],
                watch_status: asWatched ? (isSeries ? 'Watching' : 'Completed') : 'Unstarted'
            };
            if (asWatched) {
                payload.completion_date = selectedDateMode;
                if (isSeries) {
                    const sEl = document.getElementById('smart-series-s');
                    const eEl = document.getElementById('smart-series-e');
                    payload.season = parseInt((sEl && sEl.value) || '1', 10);
                    payload.episode = parseInt((eEl && eEl.value) || '1', 10);
                }
            }
            postMediaAdd(payload).then(res => {
                if (!res.success) {
                    showToast(res.error || 'No se pudo agregar', 'error');
                    btnUnstarted.disabled = false;
                    btnWatched.disabled = false;
                    return;
                }
                if (smartInput) smartInput.value = '';
                if (smartClear) smartClear.classList.add('hidden');
                clearSmartPanel();
                searchQuery = '';
                fetchMedia();
                showToast(asWatched ? `Registrada como vista: "${preview['Official Title']}"` : `Agregada para ver: "${preview['Official Title']}"`);
            }).catch(() => {
                showToast('Error de conexión', 'error');
                btnUnstarted.disabled = false;
                btnWatched.disabled = false;
            });
        }

        btnUnstarted.addEventListener('click', () => submitNew(false));
        btnWatched.addEventListener('click', () => submitNew(true));
    }

    function renderManualFallbackImdbForm(tid) {
        if (!smartPanel) return;
        let selectedDateMode = 'today';

        smartPanel.classList.remove('hidden');
        smartPanel.innerHTML = `
            <div class="media-smart-row">
                <div class="media-smart-info" style="flex-wrap: wrap; gap: 8px;">
                    <span class="media-tag" style="background: rgba(245, 158, 11, 0.14); color: var(--accent-warning); border-color: rgba(245, 158, 11, 0.35);">Sin vínculo TMDB/OMDB (${escapeHTML(tid)})</span>
                    <input type="text" id="smart-manual-title" placeholder="Título de la película o serie..." style="min-width: 210px; flex: 1; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main); font-size: 0.85rem;">
                    <input type="text" id="smart-manual-year" maxlength="4" placeholder="Año (opc)" style="width: 82px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main); font-size: 0.85rem;">
                    <select id="smart-manual-cat" style="padding: 6px 8px; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main); font-size: 0.85rem;">
                        <option value="Movie">Película</option>
                        <option value="Series">Serie</option>
                    </select>
                </div>
                <div class="media-smart-actions">
                    <button type="button" class="media-pill-btn primary" id="smart-manual-unstarted">+ Para ver</button>
                    <button type="button" class="media-pill-btn success" id="smart-manual-watched">✓ Ya la vi</button>
                </div>
            </div>
            <div class="media-smart-row" style="font-size: 0.78rem; color: var(--text-muted); flex-wrap: wrap; gap: 8px;">
                <div class="media-smart-actions">
                    <span>Si ya la viste:</span>
                    <button type="button" class="media-pill-btn active" data-manual-date="today">Hoy</button>
                    <button type="button" class="media-pill-btn" data-manual-date="yesterday">Ayer</button>
                    <button type="button" class="media-pill-btn" data-manual-date="null">Sin fecha</button>
                    <input type="date" id="smart-manual-custom-date" class="media-inline-date">
                </div>
                <div class="media-smart-actions hidden" id="smart-manual-series-row">
                    <label>T <input type="number" min="1" id="smart-manual-s" class="media-inline-num" value="1"></label>
                    <label>E <input type="number" min="1" id="smart-manual-e" class="media-inline-num" value="1"></label>
                </div>
            </div>
        `;

        const titleEl = document.getElementById('smart-manual-title');
        const yearEl = document.getElementById('smart-manual-year');
        const catEl = document.getElementById('smart-manual-cat');
        const seriesRow = document.getElementById('smart-manual-series-row');
        const customDateEl = document.getElementById('smart-manual-custom-date');
        const dateBtns = smartPanel.querySelectorAll('[data-manual-date]');
        const btnUnstarted = document.getElementById('smart-manual-unstarted');
        const btnWatched = document.getElementById('smart-manual-watched');

        if (catEl && seriesRow) {
            catEl.addEventListener('change', () => {
                seriesRow.classList.toggle('hidden', catEl.value !== 'Series');
            });
        }
        dateBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                selectedDateMode = btn.getAttribute('data-manual-date');
                if (customDateEl) customDateEl.value = '';
                dateBtns.forEach(b => b.classList.toggle('active', b === btn));
            });
        });
        if (customDateEl) {
            customDateEl.addEventListener('input', () => {
                if (customDateEl.value) {
                    selectedDateMode = customDateEl.value;
                    dateBtns.forEach(b => b.classList.remove('active'));
                }
            });
        }

        function submitManual(asWatched) {
            if (!canWriteMedia) return;
            const titleVal = (titleEl ? titleEl.value : '').trim();
            if (!titleVal) {
                showToast('Escribe el título para poder agregarla', 'error');
                if (titleEl) titleEl.focus();
                return;
            }
            const catVal = catEl ? catEl.value : 'Movie';
            const isSeries = catVal === 'Series';
            btnUnstarted.disabled = true;
            btnWatched.disabled = true;
            const payload = {
                imdb_ids: [tid],
                manual_title: titleVal,
                manual_year: (yearEl ? yearEl.value : '').trim(),
                category: catVal,
                watch_status: asWatched ? (isSeries ? 'Watching' : 'Completed') : 'Unstarted'
            };
            if (asWatched) {
                payload.completion_date = selectedDateMode;
                if (isSeries) {
                    const sEl = document.getElementById('smart-manual-s');
                    const eEl = document.getElementById('smart-manual-e');
                    payload.season = parseInt((sEl && sEl.value) || '1', 10);
                    payload.episode = parseInt((eEl && eEl.value) || '1', 10);
                }
            }
            postMediaAdd(payload).then(res => {
                if (!res.success || !(res.added && res.added.length)) {
                    showToast(res.error || 'No se pudo agregar', 'error');
                    btnUnstarted.disabled = false;
                    btnWatched.disabled = false;
                    return;
                }
                if (smartInput) smartInput.value = '';
                if (smartClear) smartClear.classList.add('hidden');
                clearSmartPanel();
                searchQuery = '';
                fetchMedia();
                const savedTitle = (res.added[0] && res.added[0]['Official Title']) || titleVal;
                showToast(asWatched ? `Registrada como vista: "${savedTitle}"` : `Agregada para ver: "${savedTitle}"`);
            }).catch(() => {
                showToast('Error de conexión', 'error');
                btnUnstarted.disabled = false;
                btnWatched.disabled = false;
            });
        }

        btnUnstarted.addEventListener('click', () => submitManual(false));
        btnWatched.addEventListener('click', () => submitManual(true));
        if (titleEl) titleEl.focus();
    }

    function renderBatchImdbBanner(checkRes) {
        if (!smartPanel) return;
        const missing = checkRes.missing || [];
        const existing = checkRes.existing || [];
        smartPanel.classList.remove('hidden');

        const existingNames = existing.map(e => `${e['Official Title']} (${e['Watch Status']})`).join(', ');
        smartPanel.innerHTML = `
            <div class="media-smart-row">
                <div class="media-smart-info">
                    <span class="media-smart-title">Detectados ${checkRes.ids.length} enlaces IMDb</span>
                    <span class="media-tag">${missing.length} nuevos · ${existing.length} ya estaban</span>
                </div>
                <div class="media-smart-actions">
                    ${missing.length && canWriteMedia ? `<button type="button" class="media-pill-btn primary" id="smart-add-batch">+ Agregar ${missing.length} para ver</button>` : ''}
                </div>
            </div>
            ${existingNames ? `<div style="font-size: 0.78rem; color: var(--text-muted);">Ya en catálogo: ${escapeHTML(existingNames)}</div>` : ''}
        `;

        const batchBtn = document.getElementById('smart-add-batch');
        if (batchBtn) {
            batchBtn.addEventListener('click', () => {
                batchBtn.disabled = true;
                batchBtn.textContent = 'Agregando...';
                postMediaAdd({ imdb_ids: missing, watch_status: 'Unstarted' }).then(res => {
                    if (!res.success) {
                        showToast(res.error || 'Error en lote', 'error');
                        batchBtn.disabled = false;
                        return;
                    }
                    if (smartInput) smartInput.value = '';
                    if (smartClear) smartClear.classList.add('hidden');
                    clearSmartPanel();
                    searchQuery = '';
                    fetchMedia();
                    showToast(`Agregadas ${(res.added || []).length} nuevas al catálogo.`);
                }).catch(() => {
                    batchBtn.disabled = false;
                    showToast('Error de conexión', 'error');
                });
            });
        }
    }

    function renderSearchMatchesPanel(q) {
        if (!smartPanel) return;
        const activeTab = document.querySelector('#view-multimedia .tab-btn.active')?.getAttribute('data-tab') || 'tab-movies';
        const otherItems = [];
        if (activeTab !== 'tab-movies') {
            mediaData.movies.filter(m => matchesSearch(m, q)).forEach(m => otherItems.push({ where: 'Películas', item: m }));
        }
        if (activeTab !== 'tab-series') {
            mediaData.series.filter(s => matchesSearch(s, q)).forEach(s => otherItems.push({ where: 'Series', item: s }));
        }
        if (activeTab !== 'tab-history') {
            mediaData.history.filter(h => matchesSearch(h, q)).forEach(h => otherItems.push({ where: 'Historial', item: h }));
        }

        if (!otherItems.length) {
            clearSmartPanel();
            return;
        }

        smartPanel.classList.remove('hidden');
        smartPanel.innerHTML = otherItems.length > 3
            ? `<div class="media-smart-summary"><span>En otras pestañas (${otherItems.length})</span><span>Desliza para ver todos</span></div>`
            : '';
        otherItems.forEach(({ where, item }) => {
            const row = document.createElement('div');
            row.className = 'media-smart-row';
            const status = item['Watch Status'] || '';
            const cDate = item['Completion Date'] ? ` · ${item['Completion Date']}` : '';
            const prog = item['Media Category'] === 'Series' ? ` · T${item['Current Season'] ?? 0} E${item['Current Episode'] ?? 0}` : '';
            row.innerHTML = `
                <div class="media-smart-info">
                    <span class="media-tag">${escapeHTML(where)}</span>
                    <span class="media-smart-title">${getDisplayTitleHTML(item)}</span>
                    <span class="media-tag">${escapeHTML(status)}${escapeHTML(prog)}${escapeHTML(cDate)}</span>
                </div>
            `;
            if (canWriteMedia) {
                const act = document.createElement('div');
                act.className = 'media-smart-actions';
                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'media-pill-btn';
                editBtn.textContent = 'Editar';
                editBtn.addEventListener('click', () => openEditModal(item));
                act.appendChild(editBtn);
                row.appendChild(act);
            }
            smartPanel.appendChild(row);
        });
    }

    function handleSmartInput() {
        const raw = (smartInput ? smartInput.value : '').trim();
        if (smartClear) smartClear.classList.toggle('hidden', !raw);

        if (!raw) {
            searchQuery = '';
            clearSmartPanel();
            renderMedia();
            return;
        }

        const ids = extractAllImdbIds(raw);
        if (!ids.length) {
            searchQuery = raw;
            renderMedia();
            renderSearchMatchesPanel(raw);
            return;
        }

        searchQuery = '';
        renderMedia();

        if (!canWriteMedia) {
            const found = findLocalByImdbId(ids[0]);
            if (found) renderExistingImdbBanner(found);
            else {
                smartPanel.classList.remove('hidden');
                smartPanel.innerHTML = `<div style="color: var(--text-muted);">No aparece en el respaldo offline (${escapeHTML(ids[0])}). Para agregar títulos abre localhost:8080 en tu laptop.</div>`;
            }
            return;
        }

        const seq = ++smartCheckSeq;
        if (ids.length === 1) {
            const localFound = findLocalByImdbId(ids[0]);
            if (localFound) {
                renderExistingImdbBanner(localFound);
                return;
            }
            smartPanel.classList.remove('hidden');
            smartPanel.innerHTML = `<div style="color: var(--text-muted);">Consultando ${escapeHTML(ids[0])} en IMDb/TMDB...</div>`;
            fetch('/api/movies/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: raw, preview: true })
            })
                .then(r => r.json())
                .then(res => {
                    if (seq !== smartCheckSeq) return;
                    if (res.existing && res.existing.length) {
                        renderExistingImdbBanner(res.existing[0]);
                    } else if (res.preview) {
                        renderNewImdbPreview(ids[0], res.preview);
                    } else {
                        renderManualFallbackImdbForm(ids[0]);
                    }
                })
                .catch(() => {
                    if (seq === smartCheckSeq) {
                        smartPanel.innerHTML = `<div style="color: var(--accent-danger);">Error consultando ${escapeHTML(ids[0])}.</div>`;
                    }
                });
        } else {
            smartPanel.classList.remove('hidden');
            smartPanel.innerHTML = `<div style="color: var(--text-muted);">Verificando ${ids.length} enlaces IMDb...</div>`;
            fetch('/api/movies/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: raw, preview: false })
            })
                .then(r => r.json())
                .then(res => {
                    if (seq !== smartCheckSeq) return;
                    renderBatchImdbBanner(res);
                })
                .catch(() => {
                    if (seq === smartCheckSeq) {
                        smartPanel.innerHTML = `<div style="color: var(--accent-danger);">Error verificando enlaces.</div>`;
                    }
                });
        }
    }

    if (smartInput) {
        smartInput.addEventListener('input', debounce(handleSmartInput, 220));
        smartInput.addEventListener('paste', () => setTimeout(handleSmartInput, 20));
    }
    if (smartClear) {
        smartClear.addEventListener('click', () => {
            if (smartInput) smartInput.value = '';
            smartClear.classList.add('hidden');
            searchQuery = '';
            clearSmartPanel();
            renderMedia();
        });
    }

    function renderMedia() {
        renderMovies(mediaData.movies);
        renderSeries(mediaData.series);
        renderHistory(mediaData.history);
    }

    function parseReleaseDate(dateStr) {
        if (!dateStr) return null;
        dateStr = dateStr.trim();
        if (dateStr === '' || dateStr.toLowerCase() === 'none' || dateStr.toLowerCase() === 'n/a') {
            return null;
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            const parts = dateStr.split('-');
            return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        }
        const parsed = new Date(dateStr);
        return !isNaN(parsed.getTime()) ? parsed : null;
    }

    function parseReleaseYear(yearStr) {
        if (!yearStr) return null;
        const match = String(yearStr).match(/\d{4}/);
        return match ? parseInt(match[0], 10) : null;
    }

    function getCompactReleaseDate(releaseDate, releaseYear) {
        const parsedDate = parseReleaseDate(releaseDate);
        if (parsedDate) {
            const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
            return `${months[parsedDate.getMonth()]}-${String(parsedDate.getFullYear()).substring(2)}`;
        }
        return releaseYear || 'N/A';
    }

    function getAvailabilityStatus(releaseDate, releaseYear, futureReleaseInfo, officialTitle) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (futureReleaseInfo && typeof futureReleaseInfo === 'string') {
            const friLower = futureReleaseInfo.toLowerCase();
            if (friLower.includes('pausada') || friLower.includes('cancelad') || friLower.includes('enlatada')) {
                return 'futuro';
            }
            const dateMatch = futureReleaseInfo.match(/(\d{4}-\d{2}-\d{2})/);
            if (dateMatch) {
                const vodParts = dateMatch[1].split('-');
                const vodDate = new Date(parseInt(vodParts[0], 10), parseInt(vodParts[1], 10) - 1, parseInt(vodParts[2], 10));
                vodDate.setDate(vodDate.getDate() + 5);
                vodDate.setHours(0, 0, 0, 0);
                if (today < vodDate) return 'futuro';
            }
        }

        const tLower = (officialTitle || '').toLowerCase();
        let thresholdDays = 135;
        const festivalTitles = ['fjord', 'fatherland', 'patria', 'yellow letters', 'gelbe briefe', 'salvation', 'kurtuluş', 'kurtulus'];
        if (festivalTitles.some(f => tLower.includes(f))) thresholdDays = 185;

        const parsedDate = parseReleaseDate(releaseDate);
        if (parsedDate) {
            parsedDate.setHours(0, 0, 0, 0);
            if (parsedDate > today) return 'futuro';
            const diffDays = Math.ceil((today - parsedDate) / (1000 * 60 * 60 * 24));
            return diffDays < thresholdDays ? 'reciente' : 'disponible';
        }

        const parsedYear = parseReleaseYear(releaseYear);
        if (parsedYear !== null) {
            return parsedYear >= 2020 ? 'futuro' : 'disponible';
        }
        return 'futuro';
    }

    function buildTopActions(item, { showWatchBtn = false, showEditBtn = false, showHideBtn = true, isHidden = false } = {}) {
        const title = item['Official Title'] || 'Título Desconocido';
        const imdbLink = item['IMDb Link'] || '';
        const topActions = document.createElement('div');
        topActions.className = 'media-top-actions';

        if (showWatchBtn && canWriteMedia) {
            const watchBtn = document.createElement('button');
            watchBtn.type = 'button';
            watchBtn.className = 'media-action-btn watch-btn';
            watchBtn.title = 'Marcar como vista hoy';
            watchBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"/></svg>`;
            watchBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                handleQuickWatched(item);
            });
            topActions.appendChild(watchBtn);
        }

        if (showEditBtn && canWriteMedia) {
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'media-action-btn edit-btn';
            editBtn.title = 'Editar estado, fecha o notas';
            editBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openEditModal(item);
            });
            topActions.appendChild(editBtn);
        }

        if (imdbLink) {
            const imdbBtn = document.createElement('a');
            imdbBtn.href = imdbLink;
            imdbBtn.target = '_blank';
            imdbBtn.rel = 'noopener';
            imdbBtn.className = 'media-imdb-icon-btn';
            imdbBtn.title = 'Abrir en IMDb (póster y detalles)';
            imdbBtn.textContent = 'IMDb';
            imdbBtn.addEventListener('click', (e) => e.stopPropagation());
            topActions.appendChild(imdbBtn);
        }

        if (showHideBtn) {
            const hideBtn = document.createElement('button');
            hideBtn.type = 'button';
            hideBtn.className = `hide-media-btn ${isHidden ? 'unhide-mode' : ''}`;
            hideBtn.title = isHidden ? 'Volver a mostrar en el listado' : 'Esconder de mi tablero';
            hideBtn.innerHTML = isHidden
                ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
            hideBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleHideTitle(title);
            });
            topActions.appendChild(hideBtn);
        }

        return topActions;
    }

    function passesScoreFilter(item) {
        const numScore = (typeof item['Vromlix Score'] === 'number') ? item['Vromlix Score'] : parseFloat(item['Vromlix Score']);
        const selectedScore = scoreFilterSelect ? scoreFilterSelect.value : 'all';
        if (selectedScore === 'top80' && (isNaN(numScore) || numScore < 80)) return false;
        if (selectedScore === 'top70' && (isNaN(numScore) || numScore < 70)) return false;
        return true;
    }

    function renderMovies(movies) {
        moviesContainer.innerHTML = '';
        if (!movies || movies.length === 0) {
            moviesContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">No tienes películas pendientes por ver.</div>';
            return;
        }

        let renderedCount = 0;
        movies.forEach(movie => {
            const title = movie['Official Title'] || 'Título Desconocido';
            const year = movie['Release Year'] || 'N/A';
            const releaseDate = movie['Release Date'] || '';
            const futureInfo = movie['Future Release Info'] || '';
            const isHidden = hiddenTitles.includes(title);

            if (!matchesSearch(movie, searchQuery)) return;
            const status = getAvailabilityStatus(releaseDate, year, futureInfo, title);
            if (!searchQuery) {
                if (status === 'futuro') return;
                if (status === 'reciente' && !showRecent) return;
            }
            if (isHidden && !showHidden && !searchQuery) return;
            if (!passesScoreFilter(movie)) return;

            renderedCount++;
            const card = document.createElement('div');
            card.className = `media-item ${isHidden ? 'hidden-state' : ''}`;

            const genre = movie['Genres'] || 'Sin género';
            const score = movie['Vromlix Score'] !== null ? movie['Vromlix Score'] : 'N/A';
            const plot = movie['Plot Summary'] || '';
            const estreno = getCompactReleaseDate(releaseDate, year);

            let statusBadge = '';
            if (status === 'futuro') {
                statusBadge = `<span class="media-tag" style="background: rgba(239, 68, 68, 0.12); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3);">🔴 Futuro</span>`;
            } else if (status === 'reciente') {
                statusBadge = `<span class="media-tag status-reciente" style="background: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3);">🟡 Reciente</span>`;
            } else {
                statusBadge = `<span class="media-tag status-disponible" style="background: rgba(16, 185, 129, 0.15); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.3);">🟢 Disponible</span>`;
            }

            const rawSpanish = (movie['Spanish Title'] || '').trim();
            const spanishTitle = rawSpanish || title;

            card.innerHTML = `
                <div class="media-title" title="Haz clic para copiar en español: ${escapeHTML(spanishTitle)}">${getDisplayTitleHTML(movie)}</div>
                <div class="media-meta" style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 4px;">
                    <span class="media-tag" title="Fecha de estreno">${escapeHTML(estreno)}</span>
                    ${statusBadge}
                    <span class="media-tag" style="max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="Género">${escapeHTML(genre.split(',')[0])}</span>
                </div>
                <div style="display: flex; justify-content: flex-end; align-items: center; margin-top: 4px;">
                    <div class="media-score">VS: <span>${score}</span></div>
                </div>
                ${plot ? `<div class="media-plot-overlay"><p>${escapeHTML(plot)}</p></div>` : ''}
            `;

            const movieTitleEl = card.querySelector('.media-title');
            if (movieTitleEl) {
                movieTitleEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyMediaTitle(spanishTitle);
                });
            }

            card.appendChild(buildTopActions(movie, { showWatchBtn: true, showHideBtn: true, isHidden }));
            moviesContainer.appendChild(card);
        });

        if (renderedCount === 0) {
            moviesContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">No hay películas que coincidan con los filtros seleccionados.</div>';
        }
    }

    function renderSeries(series) {
        seriesContainer.innerHTML = '';
        if (!series || series.length === 0) {
            seriesContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">No tienes series activas pendientes.</div>';
            return;
        }

        let renderedCount = 0;
        series.forEach(show => {
            const title = show['Official Title'] || 'Título Desconocido';
            const isHidden = hiddenTitles.includes(title);

            if (!matchesSearch(show, searchQuery)) return;
            if (isHidden && !showHidden && !searchQuery) return;
            if (!passesScoreFilter(show)) return;

            renderedCount++;
            const card = document.createElement('div');
            card.className = `media-item ${isHidden ? 'hidden-state' : ''}`;

            const season = show['Current Season'] !== null ? show['Current Season'] : '?';
            const episode = show['Current Episode'] !== null ? show['Current Episode'] : '?';
            const showStatus = show['Show Status'] || 'N/A';
            const watchStatus = show['Watch Status'] || 'N/A';
            const score = show['Vromlix Score'] !== null ? show['Vromlix Score'] : 'N/A';
            const plot = show['Plot Summary'] || '';
            const rawSpanish = (show['Spanish Title'] || '').trim();
            const spanishTitle = rawSpanish || title;

            card.innerHTML = `
                <div class="media-title" title="Haz clic para copiar en español: ${escapeHTML(spanishTitle)}">${getDisplayTitleHTML(show)}</div>
                <div class="media-meta" style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 4px;">
                    <span class="media-tag" style="color: var(--accent-primary);">Progreso: T${season} E${episode}</span>
                    <span class="media-tag">${escapeHTML(watchStatus)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                    <div style="font-size: 0.7rem; color: hsl(220, 15%, 60%);">${escapeHTML(showStatus)}</div>
                    <div class="media-score">VS: <span>${score}</span></div>
                </div>
                ${plot ? `<div class="media-plot-overlay"><p>${escapeHTML(plot)}</p></div>` : ''}
            `;

            const seriesTitleEl = card.querySelector('.media-title');
            if (seriesTitleEl) {
                seriesTitleEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyMediaTitle(spanishTitle);
                });
            }

            card.appendChild(buildTopActions(show, { showEditBtn: true, showHideBtn: true, isHidden }));
            seriesContainer.appendChild(card);
        });

        if (renderedCount === 0) {
            seriesContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">No hay series que coincidan con los filtros seleccionados.</div>';
        }
    }

    function renderHistory(history) {
        if (!historyContainer) return;
        historyContainer.innerHTML = '';
        if (!history || history.length === 0) {
            historyContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">Aún no hay registros en el historial.</div>';
            return;
        }

        let renderedCount = 0;
        const limit = searchQuery ? history.length : 24;
        for (const item of history) {
            if (renderedCount >= limit) break;
            if (!matchesSearch(item, searchQuery)) continue;
            const isSeries = item['Media Category'] === 'Series';
            if (historyFilter === 'movies' && isSeries) continue;
            if (historyFilter === 'series' && !isSeries) continue;

            renderedCount++;
            const card = document.createElement('div');
            card.className = 'media-item';

            const title = item['Official Title'] || 'Título Desconocido';
            const rawSpanish = (item['Spanish Title'] || '').trim();
            const spanishTitle = rawSpanish || title;
            const cDate = item['Completion Date'] || 'Sin fecha';
            const watchStatus = item['Watch Status'] || 'Completed';
            const score = item['Vromlix Score'] !== null ? item['Vromlix Score'] : 'N/A';
            const plot = item['Plot Summary'] || '';
            const prog = isSeries ? `<span class="media-tag" style="color: var(--accent-primary);">T${item['Current Season'] ?? 0} E${item['Current Episode'] ?? 0}</span>` : '';

            card.innerHTML = `
                <div class="media-title" title="Haz clic para copiar en español: ${escapeHTML(spanishTitle)}">${getDisplayTitleHTML(item)}</div>
                <div class="media-meta" style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 4px;">
                    <span class="media-tag">${escapeHTML(cDate)}</span>
                    ${prog}
                    <span class="media-tag">${escapeHTML(watchStatus)}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                    <div style="font-size: 0.7rem; color: hsl(220, 15%, 60%);">${isSeries ? 'Serie' : 'Película'}</div>
                    <div class="media-score">VS: <span>${score}</span></div>
                </div>
                ${plot ? `<div class="media-plot-overlay"><p>${escapeHTML(plot)}</p></div>` : ''}
            `;

            const titleEl = card.querySelector('.media-title');
            if (titleEl) {
                titleEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyMediaTitle(spanishTitle);
                });
            }

            card.appendChild(buildTopActions(item, { showEditBtn: true, showHideBtn: false }));
            historyContainer.appendChild(card);
        }

        if (renderedCount === 0) {
            historyContainer.innerHTML = '<div style="color: hsl(220, 15%, 55%); font-size: 0.85rem; grid-column: 1/-1;">Sin coincidencias en el historial.</div>';
        }
    }

    fetchMedia();
}

// ==========================================
// DOWNLOADS ORGANIZER
// ==========================================
function initDownloads() {
    const container = document.getElementById('downloads-container');
    const refreshBtn = document.getElementById('refresh-downloads-btn');
    if (!container) return;

    function loadDownloads() {
        container.innerHTML = '<tr><td colspan="4" style="text-align: center; color: hsl(220, 15%, 50%);">Buscando archivos...</td></tr>';
        
        fetch('/api/downloads')
            .then(res => res.json())
            .then(data => {
                container.innerHTML = '';
                if (data.error) {
                    container.innerHTML = `<tr><td colspan="4" style="color: var(--accent-warning); text-align: center;">${data.error}</td></tr>`;
                    return;
                }
                
                const files = data.files || [];
                if (files.length === 0) {
                    container.innerHTML = '<tr><td colspan="4" style="text-align: center; color: hsl(220, 15%, 50%);">No hay archivos en la carpeta de Descargas.</td></tr>';
                    return;
                }

                files.forEach(file => {
                    const row = document.createElement('tr');
                    
                    const nameTd = document.createElement('td');
                    nameTd.textContent = file.name;
                    nameTd.title = file.name;
                    
                    const sizeTd = document.createElement('td');
                    sizeTd.textContent = file.size_formatted;
                    
                    const dateTd = document.createElement('td');
                    dateTd.textContent = file.date;
                    
                    const actionTd = document.createElement('td');
                    actionTd.className = 'action-td';
                    actionTd.style.textAlign = 'center';
                    
                    const archiveBtn = document.createElement('button');
                    archiveBtn.className = 'btn-action-downloads archive-btn';
                    archiveBtn.innerHTML = '📁 Docs';
                    archiveBtn.title = 'Mover a 05_docs';
                    archiveBtn.addEventListener('click', () => {
                        archiveFile(file.name);
                    });
                    
                    const deleteBtn = document.createElement('button');
                    deleteBtn.className = 'btn-action-downloads delete-btn';
                    deleteBtn.innerHTML = '🗑️';
                    deleteBtn.title = 'Borrar permanentemente';
                    deleteBtn.addEventListener('click', () => {
                        if (confirm(`¿Estás seguro de que deseas eliminar permanentemente: \n"${file.name}"?`)) {
                            deleteFile(file.name);
                        }
                    });
                    
                    actionTd.appendChild(archiveBtn);
                    actionTd.appendChild(deleteBtn);
                    
                    row.appendChild(nameTd);
                    row.appendChild(sizeTd);
                    row.appendChild(dateTd);
                    row.appendChild(actionTd);
                    
                    container.appendChild(row);
                });
            })
            .catch(err => {
                console.error("Error loading downloads:", err);
                container.innerHTML = '<tr><td colspan="4" style="color: var(--accent-danger); text-align: center;">Error de conexión.</td></tr>';
            });
    }

    function archiveFile(filename) {
        fetch('/api/downloads/archive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showToast("Archivo movido a 05_docs");
                loadDownloads();
            } else {
                showToast(data.error || "Error al archivar", "error");
            }
        })
        .catch(err => {
            console.error("Error archiving file:", err);
            showToast("Error de conexión", "error");
        });
    }

    function deleteFile(filename) {
        fetch('/api/downloads/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filename })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                showToast("Archivo eliminado");
                loadDownloads();
            } else {
                showToast(data.error || "Error al eliminar", "error");
            }
        })
        .catch(err => {
            console.error("Error deleting file:", err);
            showToast("Error de conexión", "error");
        });
    }

    refreshBtn.addEventListener('click', loadDownloads);
    loadDownloads();
}

// ==========================================
// ANTIGRAVITY CHATS LOG HISTORY & REAL-TIME SEARCH
// ==========================================
function initChats() {
    const container = document.getElementById('chats-container');
    const refreshBtn = document.getElementById('refresh-chats-btn');
    const searchInput = document.getElementById('chat-search-input');
    const scopeSelect = document.getElementById('chat-search-scope');
    const sortSelect = document.getElementById('chat-search-sort');
    const countBadge = document.getElementById('chat-search-count-badge');
    const headerTitle = document.getElementById('chats-header-title');
    const filterContainer = document.getElementById('chats-domain-filters');
    let allChats = [];
    let activeDomain = 'all';
    let chatsVisibleLimit = 40;
    let chatsLoaded = false;
    let lastChatsFetchAt = 0;

    function copyChatText(text, successMsg) {
        const fallbackCopy = () => {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.cssText = 'position:fixed;opacity:0;';
                document.body.appendChild(ta);
                ta.select();
                const ok = document.execCommand('copy');
                document.body.removeChild(ta);
                showToast(ok ? successMsg : 'Error al copiar', ok ? 'success' : 'error');
            } catch (err) {
                console.error('Copy fallback error:', err);
                showToast('Error al copiar', 'error');
            }
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text)
                .then(() => showToast(successMsg))
                .catch(() => fallbackCopy());
        } else {
            fallbackCopy();
        }
    }

    const DOMAINS_CONFIG = [
        { id: 'all', label: 'Todos' },
        { id: 'active', label: '🟢 Activos' },
        { id: 'archived', label: '📦 Archivados' },
        { id: 'subagents', label: '🤖 Subagentes' },
        { id: 'dev', label: '💻 Dev & IA', regex: /\b(dev|python|script|agent|agente|código|code|github|sqlite|gemini|vps|pm2|server|api|dashboard|linux|ubuntu|docker|fix|error|bash|terminal|html|css|js|web|transcrip|micrófono|audio|xml|json|browser|reloj|video|ffmpeg|git|ublacklist|automatiz|túnel|scraping|skills|plugins|pines|localhost)\b/i },
        { id: 'turismo', label: '🚐 Merakirai & Turismo', regex: /\b(merakirai|turismo|viaje|viajes|sectur|buap|xochimilco|chiapas|oaxaca|tour|paquete|cotiza|van|itinerario|alma)\b/i },
        { id: 'fe', label: '🏛️ Fe & LDS', regex: /\b(iglesia|lds|oración|oraciones|sacramental|conferencia|autosuficiencia|resiliencia|doctrina|evangelio|mormón|clase|taller|élderes|sud)\b/i },
        { id: 'genealogia', label: '📜 Genealogía', regex: /\b(genealogía|mochitlán|guerrero|familysearch|árbol|antepasados|parroquia|bautismo|defunción|paleografía|partida)\b/i },
        { id: 'carrera', label: '💼 Carrera & Finanzas', regex: /\b(cv|curriculum|entrevista|empleo|remoto|sat|fiscal|factura|finanzas|power bi|excel|olinia|english4kids|candidatura|reclutamiento|salario|impuesto|afore|inglés|english)\b/i },
        { id: 'cultura', label: '🎬 Cine & Cultura', regex: /\b(película|películas|serie|series|imdb|cine|física|cuántica|nba|celtics|música|spotify|cerati|apeiron|novela|libro|poema)\b/i },
        { id: 'vida', label: '🌱 Vida & Hábitos', regex: /\b(salud|bienestar|al-anon|alateen|avena|receta|personal|perfil|limpieza|hábito|psicol|dormir|sueño|mutual|jessica)\b/i }
    ];

    function classifyChat(chat) {
        if (chat.domain_id && chat.domain_label) {
            return { id: chat.domain_id, label: chat.domain_label };
        }
        const text = ((chat.title || '') + ' ' + (chat.user_text || '') + ' ' + (chat.assistant_text || '')).toLowerCase();
        for (const d of DOMAINS_CONFIG) {
            if (d.regex && d.regex.test(text)) {
                return { id: d.id, label: d.label };
            }
        }
        return { id: 'dev', label: '💻 Dev & Sistema' };
    }

    function accentInsensitivePattern(term) {
        const map = {
            a: '[aáàäâ]', e: '[eéèëê]', i: '[iíìïî]',
            o: '[oóòöô]', u: '[uúùüû]', n: '[nñ]',
        };
        return Array.from(term).map(ch => {
            const lower = ch.toLowerCase();
            if (map[lower]) return map[lower];
            return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }).join('');
    }

    // Constructor de Regex con límites alfanuméricos estrictos (Lookaround) e insensible a acentos
    function buildTermRegex(term, globalMode = false) {
        const pat = accentInsensitivePattern(term);
        const flags = globalMode ? 'gi' : 'i';
        if (term.length <= 4) {
            return new RegExp(`(?<=^|[^a-záéíóúüñ0-9])(${pat})(?=$|[^a-záéíóúüñ0-9])`, flags);
        }
        return new RegExp(`(${pat})`, flags);
    }

    function highlightTerm(text, rawQuery) {
        if (!text || !rawQuery) return escapeHTML(text || '');
        const terms = rawQuery.trim().split(/\s+/).filter(Boolean);
        if (terms.length === 0) return escapeHTML(text);
        const parts = terms.map(t => {
            const pat = accentInsensitivePattern(t);
            return t.length <= 4 ? `(?<=^|[^a-záéíóúüñ0-9])(?:${pat})(?=$|[^a-záéíóúüñ0-9])` : `(?:${pat})`;
        });
        const re = new RegExp(`(${parts.join('|')})`, 'gi');
        const escapedText = escapeHTML(text);
        return escapedText.replace(re, '<mark style="background: rgba(0, 240, 255, 0.25); color: #00f0ff; border-radius: 3px; padding: 0 3px; font-weight: 700;">$1</mark>');
    }

    let chatHoverPopover = null;
    function getChatHoverPopover() {
        if (!chatHoverPopover) {
            chatHoverPopover = document.createElement('div');
            chatHoverPopover.id = 'chat-hover-popover';
            chatHoverPopover.className = 'chat-hover-popover hidden';
            chatHoverPopover.setAttribute('role', 'tooltip');
            document.body.appendChild(chatHoverPopover);
        }
        return chatHoverPopover;
    }

    function hideChatHoverPopover() {
        if (chatHoverPopover) {
            chatHoverPopover.classList.add('hidden');
        }
    }

    function showChatHoverPopover(anchorEl, chat) {
        const pop = getChatHoverPopover();
        const previewText = (chat.last_assistant || '').trim() || 'Sin respuesta registrada en este chat.';
        pop.innerHTML = `
            <div class="chat-hover-popover-header">
                <span>Última respuesta</span>
                <span class="chat-hover-popover-date">${escapeHTML(chat.date || '')}</span>
            </div>
            <div class="chat-hover-popover-body">${escapeHTML(previewText).replace(/\n/g, '<br>')}</div>
        `;
        pop.classList.remove('hidden');

        const rect = anchorEl.getBoundingClientRect();
        const popRect = pop.getBoundingClientRect();
        const margin = 10;
        let left = rect.right - popRect.width;
        if (left < margin) left = margin;
        if (left + popRect.width > window.innerWidth - margin) {
            left = window.innerWidth - popRect.width - margin;
        }
        let top = rect.top - popRect.height - 8;
        if (top < margin) {
            top = rect.bottom + 8;
        }
        if (top + popRect.height > window.innerHeight - margin) {
            top = Math.max(margin, window.innerHeight - popRect.height - margin);
        }
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
    }

    function extractSmartSnippet(chat, rawQuery) {
        if (!rawQuery) {
            return '';
        }

        const m = chat._searchMatch;
        if (m) {
            if (m.snippet_type === 'user' && m.snippet) {
                return `<div class="chat-snippet" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px; line-height: 1.4;"><span style="color: var(--accent-primary); font-weight: 700;">👤 Pregunta:</span> "${highlightTerm(m.snippet, rawQuery)}"</div>`;
            }
            if (m.snippet_type === 'assistant' && m.snippet) {
                return `<div class="chat-snippet" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px; line-height: 1.4;"><span style="color: var(--accent-secondary); font-weight: 700;">🤖 Respuesta:</span> "${highlightTerm(m.snippet, rawQuery)}"</div>`;
            }
            if (m.snippet_type === 'title') {
                return `<div class="chat-snippet" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px; line-height: 1.4;"><span style="color: #10b981; font-weight: 700;">🏷️ Título:</span> Coincidencia directa en el tema del chat.</div>`;
            }
            if (m.snippet_type === 'id') {
                return `<div class="chat-snippet" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px; line-height: 1.4;"><span style="color: #10b981; font-weight: 700;">🆔 ID:</span> Coincidencia en el identificador del chat.</div>`;
            }
        }

        const terms = rawQuery.trim().split(/\s+/).filter(Boolean);
        if (terms.length === 0) return '';
        const primaryTerm = terms[0];

        const titleRegex = buildTermRegex(primaryTerm);
        if (chat.title && titleRegex.test(chat.title)) {
            return `<div class="chat-snippet" style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 5px; line-height: 1.4;"><span style="color: #10b981; font-weight: 700;">🏷️ Título:</span> Coincidencia exacta en el tema del chat.</div>`;
        }

        return '';
    }

    function renderFilterChips() {
        if (!filterContainer) return;
        filterContainer.innerHTML = '';

        const mainChats = allChats.filter(c => !c.is_subagent);

        DOMAINS_CONFIG.forEach(d => {
            let count = 0;
            if (d.id === 'all') {
                count = mainChats.length;
            } else if (d.id === 'active') {
                count = mainChats.filter(c => !c.archived).length;
            } else if (d.id === 'archived') {
                count = mainChats.filter(c => Boolean(c.archived)).length;
            } else if (d.id === 'subagents') {
                count = allChats.filter(c => Boolean(c.is_subagent)).length;
            } else {
                count = mainChats.filter(c => classifyChat(c).id === d.id).length;
            }

            const chip = document.createElement('button');
            chip.className = `chat-domain-chip ${activeDomain === d.id ? 'active' : ''}`;
            chip.textContent = `${d.label} (${count})`;
            chip.addEventListener('click', () => {
                activeDomain = d.id;
                chatsVisibleLimit = 40;
                renderFilterChips();
                const q = searchInput ? searchInput.value.trim() : '';
                filterChats(q, q.length === 2 && lastServerSearchKey.endsWith('::' + q));
            });
            filterContainer.appendChild(chip);
        });
    }

    function renderChats(chatsToRender, query = '') {
        container.innerHTML = '';
        if (chatsToRender.length === 0) {
            // Si hay búsqueda activa pero estamos en una categoría que no tiene coincidencias
            if (query && activeDomain !== 'all') {
                const globalMatches = allChats.filter(c => !c.is_subagent && lastServerMatchesMap.has(c.id));
                if (globalMatches.length > 0) {
                    const archivedOnlyCount = globalMatches.filter(c => Boolean(c.archived)).length;
                    const suggestArchived = (activeDomain !== 'archived' && archivedOnlyCount > 0 && archivedOnlyCount === globalMatches.length);
                    const targetTab = suggestArchived ? 'archived' : 'all';
                    const targetLabel = suggestArchived ? '📦 Archivados' : '"Todos"';
                    container.innerHTML = `
                        <div style="text-align: center; padding: 30px 20px; color: var(--text-secondary);">
                            <div style="font-size: 0.95rem; margin-bottom: 6px;">No hay resultados para "<strong>${escapeHTML(query)}</strong>" en esta categoría.</div>
                            <div style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 14px;">Encontramos <strong>${globalMatches.length} coincidencia${globalMatches.length === 1 ? '' : 's'}</strong> en ${targetLabel}.</div>
                            <button id="switch-to-all-search-btn" class="chat-domain-chip active" style="margin: 0 auto; display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-size: 0.85rem; cursor: pointer; border-radius: 20px;">
                                🔍 Ver ${globalMatches.length} coincidencia${globalMatches.length === 1 ? '' : 's'} en ${targetLabel}
                            </button>
                        </div>
                    `;
                    const switchBtn = document.getElementById('switch-to-all-search-btn');
                    if (switchBtn) {
                        switchBtn.addEventListener('click', () => {
                            activeDomain = targetTab;
                            renderFilterChips();
                            filterChats(query, true);
                        });
                    }
                    return;
                }
            }

            // Si estamos en la pestaña de archivados y no hay chats archivados
            if (activeDomain === 'archived' && !query) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
                        <div style="font-size: 2.2rem; margin-bottom: 10px;">📦</div>
                        <div style="font-size: 1rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px;">No tienes chats archivados actualmente</div>
                        <div style="font-size: 0.82rem; max-width: 440px; margin: 0 auto; line-height: 1.5; color: var(--text-muted);">
                            Para archivar una conversación y limpiar tu bandeja de activos, haz clic en el botón <strong>"📦 Archivar"</strong> en cualquiera de tus chats. Podrás consultarla o desarchivarla aquí en cualquier momento con un solo clic.
                        </div>
                    </div>
                `;
                return;
            }

            // Si estamos en la pestaña de activos y no hay chats activos
            if (activeDomain === 'active' && !query) {
                container.innerHTML = `
                    <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
                        <div style="font-size: 2.2rem; margin-bottom: 10px;">🟢</div>
                        <div style="font-size: 1rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 6px;">No tienes chats activos actualmente</div>
                        <div style="font-size: 0.82rem; max-width: 440px; margin: 0 auto; line-height: 1.5; color: var(--text-muted);">
                            Todos tus chats se encuentran en <strong>"📦 Archivados"</strong>. Puedes desarchivar cualquiera haciendo clic en <strong>"📂 Desarchivar"</strong>.
                        </div>
                    </div>
                `;
                return;
            }

            container.innerHTML = `<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 25px 20px; text-align: center;">No se encontraron chats que coincidan con "<strong>${escapeHTML(query)}</strong>" bajo los filtros seleccionados.</div>`;
            return;
        }

        const visibleList = chatsToRender.slice(0, chatsVisibleLimit);
        const fragment = document.createDocumentFragment();

        visibleList.forEach(chat => {
            const domainInfo = classifyChat(chat);
            const isArchived = Boolean(chat.archived);
            const isPinned = Boolean(chat.pinned);

            const item = document.createElement('div');
            item.className = `chat-item ${isArchived ? 'is-archived' : ''}`;

            const snippetHTML = extractSmartSnippet(chat, query);
            const subagentBadge = chat.is_subagent
                ? `<span class="chat-badge chat-badge-subagent" title="Subagente creado dentro de ${escapeHTML(chat.parent_title || chat.parent_id || '')}">🤖 Subagente${chat.parent_title ? `: ${escapeHTML(chat.parent_title)}` : ''}</span>`
                : (chat.subagent_count > 0
                    ? `<span class="chat-badge chat-badge-subagent" title="Este chat creó ${chat.subagent_count} subagente(s)">🤖 ${chat.subagent_count} subagente${chat.subagent_count === 1 ? '' : 's'}</span>`
                    : '');

            const archiveSvg = isArchived
                ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><rect x="2" y="4" width="20" height="5" rx="2"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M12 17v-5"/><path d="m9.5 14.5 2.5-2.5 2.5 2.5"/></svg>'
                : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><rect x="2" y="4" width="20" height="5" rx="2"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>';

            item.innerHTML = `
                <div class="chat-info" style="flex: 1; min-width: 0;">
                    <div class="chat-title-row" style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <span class="chat-title" style="font-weight: 600; font-size: 0.95rem; color: var(--text-primary);">${highlightTerm(chat.title, query)}</span>
                    </div>
                    <div class="chat-badges-row">
                        ${isPinned ? '<span class="chat-badge chat-badge-pinned">📌 Fijado</span>' : ''}
                        ${isArchived ? '<span class="chat-badge chat-badge-archived">📦 Archivado</span>' : ''}
                        ${subagentBadge}
                        <span class="chat-badge chat-badge-domain">${domainInfo.label}</span>
                        <span style="font-size: 0.72rem; color: var(--text-muted);">📅 ${chat.date}</span>
                    </div>
                    ${snippetHTML}
                </div>
                <div class="chat-actions-group">
                    <button type="button" class="chat-icon-btn chat-preview-btn" aria-label="Ver última respuesta">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                    <button type="button" class="chat-icon-btn chat-edit-title-btn has-floating-tip" data-tip="Renombrar chat manualmente" aria-label="Renombrar chat manualmente">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" width="14" height="14"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                    <button type="button" class="chat-icon-btn chat-copy-title-btn" title="Copiar título" aria-label="Copiar título">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>
                    </button>
                    <button type="button" class="chat-icon-btn chat-copy-id-btn" title="Copiar ID (${escapeHTML(chat.id.substring(0, 8))}...)" aria-label="Copiar ID">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    </button>
                    <button type="button" class="chat-icon-btn chat-archive-action-btn ${isArchived ? 'is-archived' : ''}" title="${isArchived ? 'Desarchivar' : 'Archivar'}" aria-label="${isArchived ? 'Desarchivar' : 'Archivar'}">
                        ${archiveSvg}
                    </button>
                </div>
            `;

            // Preview Last Assistant Response on Hover / Focus / Click
            const previewBtn = item.querySelector('.chat-preview-btn');
            if (previewBtn) {
                previewBtn.addEventListener('mouseenter', () => showChatHoverPopover(previewBtn, chat));
                previewBtn.addEventListener('mouseleave', hideChatHoverPopover);
                previewBtn.addEventListener('focus', () => showChatHoverPopover(previewBtn, chat));
                previewBtn.addEventListener('blur', hideChatHoverPopover);
                previewBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const pop = getChatHoverPopover();
                    if (pop.classList.contains('hidden')) {
                        showChatHoverPopover(previewBtn, chat);
                    } else {
                        hideChatHoverPopover();
                    }
                });
            }

            // Toggle Archive Action
            const archiveBtn = item.querySelector('.chat-archive-action-btn');
            if (archiveBtn) {
                archiveBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    hideChatHoverPopover();
                    const newStatus = !isArchived;
                    fetch('/api/conversations/archive', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: chat.id, archived: newStatus })
                    })
                    .then(res => res.json())
                    .then(data => {
                        if (data.success) {
                            chat.archived = newStatus;
                            showToast(newStatus ? '📦 Conversación archivada' : '📂 Conversación desarchivada', 'success');
                            renderFilterChips();
                            const curQ = searchInput ? searchInput.value.trim() : '';
                            filterChats(curQ, curQ.length === 2 && lastServerSearchKey.endsWith('::' + curQ));
                        }
                    })
                    .catch(err => {
                        console.error('Error toggling archive:', err);
                        showToast('Error al archivar conversación', 'error');
                    });
                });
            }

            // Manual Inline Rename Button
            const editTitleBtn = item.querySelector('.chat-edit-title-btn');
            const titleRow = item.querySelector('.chat-title-row');
            if (editTitleBtn && titleRow) {
                const restoreTitleView = () => {
                    titleRow.innerHTML = `<span class="chat-title" style="font-weight: 600; font-size: 0.95rem; color: var(--text-primary);">${highlightTerm(chat.title, query)}</span>`;
                };

                editTitleBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    hideChatHoverPopover();
                    if (titleRow.querySelector('.chat-inline-rename-wrap')) {
                        restoreTitleView();
                        return;
                    }

                    titleRow.innerHTML = `
                        <div class="chat-inline-rename-wrap">
                            <input type="text" class="chat-inline-rename-input" maxlength="120" aria-label="Nuevo título del chat" />
                            <button type="button" class="chat-inline-rename-btn save" title="Guardar (Enter)" aria-label="Guardar título">✓</button>
                            <button type="button" class="chat-inline-rename-btn cancel" title="Cancelar (Esc)" aria-label="Cancelar edición">✕</button>
                        </div>
                    `;

                    const inputEl = titleRow.querySelector('.chat-inline-rename-input');
                    const saveBtn = titleRow.querySelector('.chat-inline-rename-btn.save');
                    const cancelBtn = titleRow.querySelector('.chat-inline-rename-btn.cancel');
                    inputEl.value = chat.title;
                    inputEl.focus();
                    inputEl.select();

                    const commitRename = () => {
                        const proposed = inputEl.value.replace(/\s+/g, ' ').trim();
                        if (!proposed) {
                            showToast('El título no puede estar vacío', 'error');
                            inputEl.focus();
                            return;
                        }
                        if (proposed === chat.title) {
                            restoreTitleView();
                            return;
                        }
                        inputEl.disabled = true;
                        saveBtn.disabled = true;
                        cancelBtn.disabled = true;

                        fetch('/api/conversations/rename-single', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ id: chat.id, title: proposed })
                        })
                        .then(res => res.json())
                        .then(data => {
                            if (!data.success) {
                                showToast(data.error || 'No se pudo renombrar el chat', 'error');
                                inputEl.disabled = false;
                                saveBtn.disabled = false;
                                cancelBtn.disabled = false;
                                inputEl.focus();
                                return;
                            }
                            chat.title = data.title;
                            restoreTitleView();
                            showToast('✏️ Título actualizado', 'success');
                        })
                        .catch(err => {
                            console.error('Error renombrando chat manualmente:', err);
                            showToast('Error de conexión al renombrar', 'error');
                            inputEl.disabled = false;
                            saveBtn.disabled = false;
                            cancelBtn.disabled = false;
                        });
                    };

                    saveBtn.addEventListener('click', (ev) => { ev.stopPropagation(); commitRename(); });
                    cancelBtn.addEventListener('click', (ev) => { ev.stopPropagation(); restoreTitleView(); });
                    inputEl.addEventListener('click', (ev) => ev.stopPropagation());
                    inputEl.addEventListener('keydown', (ev) => {
                        if (ev.key === 'Enter') {
                            ev.preventDefault();
                            commitRename();
                        } else if (ev.key === 'Escape') {
                            ev.preventDefault();
                            restoreTitleView();
                        }
                    });
                });
            }

            // Copy Title Button
            const copyTitleBtn = item.querySelector('.chat-copy-title-btn');
            if (copyTitleBtn) {
                copyTitleBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyChatText(chat.title, `Título copiado: "${chat.title}"`);
                });
            }

            // Copy ID Button
            const copyIdBtn = item.querySelector('.chat-copy-id-btn');
            if (copyIdBtn) {
                copyIdBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    copyChatText(chat.id, `ID copiado: ${chat.id.substring(0, 8)}...`);
                });
            }

            fragment.appendChild(item);
        });

        const scrollWrap = container ? container.closest('.scrollable-content') : null;
        if (scrollWrap && !scrollWrap.dataset.popoverScrollBound) {
            scrollWrap.dataset.popoverScrollBound = '1';
            scrollWrap.addEventListener('scroll', hideChatHoverPopover, { passive: true });
        }

        container.appendChild(fragment);

        if (chatsToRender.length > visibleList.length) {
            const remaining = chatsToRender.length - visibleList.length;
            const loadMoreWrap = document.createElement('div');
            loadMoreWrap.style.cssText = 'text-align: center; padding: 14px 0;';
            const moreBtn = document.createElement('button');
            moreBtn.type = 'button';
            moreBtn.className = 'chat-domain-chip active';
            moreBtn.style.cssText = 'padding: 8px 18px; font-size: 0.85rem; cursor: pointer;';
            moreBtn.textContent = `⬇️ Cargar 40 chats más (${remaining} restantes)`;
            moreBtn.addEventListener('click', () => {
                chatsVisibleLimit += 40;
                renderChats(chatsToRender, query);
            });
            loadMoreWrap.appendChild(moreBtn);
            container.appendChild(loadMoreWrap);
        }
    }

    let searchDebounceTimer = null;
    let searchAbortCtrl = null;
    let lastServerSearchKey = '';
    let lastServerMatchesMap = new Map();
    const crossBanner = document.getElementById('chats-search-cross-banner');

    function hideCrossBanner() {
        if (crossBanner) {
            crossBanner.classList.add('hidden');
            crossBanner.innerHTML = '';
        }
    }

    function updateCrossBanner(activeQuery) {
        if (!crossBanner || !activeQuery || lastServerMatchesMap.size === 0) {
            hideCrossBanner();
            return;
        }
        const matchedMain = allChats.filter(c => !c.is_subagent && lastServerMatchesMap.has(c.id));
        const matchedSubs = allChats.filter(c => Boolean(c.is_subagent) && lastServerMatchesMap.has(c.id));
        const archivedMatches = matchedMain.filter(c => Boolean(c.archived));
        const activeMatches = matchedMain.filter(c => !c.archived);

        const hints = [];
        if (activeDomain !== 'archived' && activeDomain !== 'all' && archivedMatches.length > 0) {
            hints.push({
                text: `📦 También hay <strong>${archivedMatches.length}</strong> coincidencia${archivedMatches.length === 1 ? '' : 's'} en <strong>Archivados</strong>`,
                target: 'archived',
                btn: 'Ver archivados'
            });
        } else if (activeDomain === 'archived' && activeMatches.length > 0) {
            hints.push({
                text: `🟢 También hay <strong>${activeMatches.length}</strong> coincidencia${activeMatches.length === 1 ? '' : 's'} en <strong>Activos</strong>`,
                target: 'active',
                btn: 'Ver activos'
            });
        }
        if (activeDomain !== 'subagents' && matchedSubs.length > 0) {
            hints.push({
                text: `🤖 <strong>${matchedSubs.length}</strong> coincidencia${matchedSubs.length === 1 ? '' : 's'} en <strong>Subagentes</strong>`,
                target: 'subagents',
                btn: 'Ver subagentes'
            });
        }

        if (hints.length === 0) {
            hideCrossBanner();
            return;
        }

        const primary = hints[0];
        crossBanner.innerHTML = `
            <span>${primary.text}</span>
            <button type="button" class="chats-cross-jump-btn">${primary.btn}</button>
        `;
        crossBanner.classList.remove('hidden');
        const btn = crossBanner.querySelector('.chats-cross-jump-btn');
        if (btn) {
            btn.addEventListener('click', () => {
                activeDomain = primary.target;
                chatsVisibleLimit = 40;
                renderFilterChips();
                filterChats(activeQuery, true);
            });
        }
    }

    function applyDomainFilter(list) {
        if (activeDomain === 'all') {
            return list.filter(c => !c.is_subagent);
        } else if (activeDomain === 'active') {
            return list.filter(c => !c.is_subagent && !c.archived);
        } else if (activeDomain === 'archived') {
            return list.filter(c => !c.is_subagent && Boolean(c.archived));
        } else if (activeDomain === 'subagents') {
            return list.filter(c => Boolean(c.is_subagent));
        }
        return list.filter(c => !c.is_subagent && classifyChat(c).id === activeDomain);
    }

    function renderFilteredWithMatches(query) {
        const sortMode = sortSelect ? sortSelect.value : 'date';
        const domainPool = applyDomainFilter(allChats);

        const scoredList = [];
        domainPool.forEach(chat => {
            const matchInfo = lastServerMatchesMap.get(chat.id);
            if (matchInfo) {
                chat._searchMatch = matchInfo;
                scoredList.push({ chat, score: matchInfo.score });
            }
        });

        scoredList.sort((a, b) => {
            const pinA = Boolean(a.chat.pinned);
            const pinB = Boolean(b.chat.pinned);
            if (pinA !== pinB) return pinB ? 1 : -1;
            if (pinA && pinB) {
                return (a.chat.pin_rank ?? 9999) - (b.chat.pin_rank ?? 9999);
            }
            if (sortMode === 'relevance') {
                if (b.score !== a.score) return b.score - a.score;
            }
            return (b.chat.mtime || 0) - (a.chat.mtime || 0);
        });

        const filtered = scoredList.map(item => item.chat);
        if (countBadge) {
            countBadge.textContent = `${filtered.length} coincidencia${filtered.length === 1 ? '' : 's'}`;
            countBadge.style.display = 'inline-block';
        }
        updateCrossBanner(query);
        renderChats(filtered, query);
    }

    function filterChats(query, forceEnter = false) {
        const cleanQuery = (query || '').trim();
        const scope = scopeSelect ? scopeSelect.value : 'all';

        if (!cleanQuery) {
            if (searchAbortCtrl) searchAbortCtrl.abort();
            lastServerSearchKey = '';
            lastServerMatchesMap = new Map();
            allChats.forEach(c => { delete c._searchMatch; });
            hideCrossBanner();

            const filtered = applyDomainFilter(allChats).slice().sort((a, b) => {
                const pinA = Boolean(a.pinned);
                const pinB = Boolean(b.pinned);
                if (pinA !== pinB) return pinB ? 1 : -1;
                if (pinA && pinB) {
                    return (a.pin_rank ?? 9999) - (b.pin_rank ?? 9999);
                }
                return (b.mtime || 0) - (a.mtime || 0);
            });
            if (countBadge) {
                countBadge.style.display = 'none';
            }
            renderChats(filtered, '');
            return;
        }

        // Mínimo 3 letras al escribir (2 letras permitidas si el usuario presiona Enter explícitamente)
        if (cleanQuery.length < 3 && !(forceEnter && cleanQuery.length >= 2)) {
            if (countBadge) {
                countBadge.textContent = cleanQuery.length === 2 ? 'Enter para buscar' : 'Mín. 3 letras';
                countBadge.style.display = 'inline-block';
            }
            return;
        }

        const cacheKey = `${scope}::${cleanQuery}`;
        if (cacheKey === lastServerSearchKey && lastServerMatchesMap.size >= 0) {
            renderFilteredWithMatches(cleanQuery);
            return;
        }

        if (searchAbortCtrl) {
            searchAbortCtrl.abort();
        }
        searchAbortCtrl = new AbortController();

        if (countBadge) {
            countBadge.textContent = 'Buscando...';
            countBadge.style.display = 'inline-block';
        }

        fetch(`/api/conversations/search?q=${encodeURIComponent(cleanQuery)}&scope=${encodeURIComponent(scope)}`, {
            signal: searchAbortCtrl.signal
        })
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    showToast(data.error, 'error');
                    return;
                }
                lastServerSearchKey = cacheKey;
                const nextMap = new Map();
                (data.results || []).forEach(r => nextMap.set(r.id, r));
                lastServerMatchesMap = nextMap;
                renderFilteredWithMatches(cleanQuery);
            })
            .catch(err => {
                if (err && err.name === 'AbortError') return;
                console.error('Error buscando chats:', err);
                showToast('Error al buscar en chats', 'error');
            });
    }

    function loadChats() {
        chatsLoaded = true;
        if (allChats.length === 0) {
            container.innerHTML = '<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 14px;">Cargando historial de chats (modo ligero)...</div>';
        }

        fetch('/api/conversations?lite=1')
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    container.innerHTML = `<div style="color: var(--accent-warning); font-size: 0.85rem; padding: 10px;">${data.error}</div>`;
                    return;
                }

                lastChatsFetchAt = Date.now();
                lastServerSearchKey = '';
                allChats = data.conversations || [];
                const mainCount = allChats.filter(c => !c.is_subagent).length;
                if (headerTitle) {
                    headerTitle.textContent = `Chats de Antigravity (${mainCount} chats, incluye archivados)`;
                }
                renderFilterChips();
                const currentQuery = searchInput ? searchInput.value.trim() : '';
                filterChats(currentQuery, currentQuery.length === 2);
            })
            .catch(err => {
                chatsLoaded = false;
                console.error("Error loading chats:", err);
                container.innerHTML = `<div style="color: var(--accent-danger); font-size: 0.85rem; padding: 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;"><span>Error al conectar con la API de chats (requiere servidor local activo).</span><button type="button" class="btn-xs-toggle active" onclick="document.getElementById('refresh-chats-btn').click()">↻ Reintentar</button></div>`;
            });
    }

    const searchClearBtn = document.getElementById('chat-search-clear-btn');
    const syncSearchClearBtn = () => {
        if (!searchClearBtn || !searchInput) return;
        searchClearBtn.classList.toggle('hidden', !searchInput.value.trim());
    };
    syncSearchClearBtn();

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            syncSearchClearBtn();
            chatsVisibleLimit = 40;
            if (!chatsLoaded) {
                loadChats();
                return;
            }
            const val = e.target.value.trim();
            if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
            if (!val) {
                filterChats('');
                return;
            }
            if (val.length < 3) {
                filterChats(val, false);
                return;
            }
            searchDebounceTimer = setTimeout(() => {
                filterChats(val, false);
            }, 220);
        });
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
                chatsVisibleLimit = 40;
                filterChats(searchInput.value.trim(), true);
            } else if (e.key === 'Escape' && searchInput.value) {
                if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
                searchInput.value = '';
                syncSearchClearBtn();
                chatsVisibleLimit = 40;
                filterChats('');
            }
        });
    }

    if (searchClearBtn && searchInput) {
        searchClearBtn.addEventListener('click', () => {
            if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
            searchInput.value = '';
            syncSearchClearBtn();
            chatsVisibleLimit = 40;
            filterChats('');
            searchInput.focus();
        });
    }

    if (scopeSelect) {
        scopeSelect.addEventListener('change', () => {
            chatsVisibleLimit = 40;
            lastServerSearchKey = '';
            const currentQuery = searchInput ? searchInput.value.trim() : '';
            filterChats(currentQuery, currentQuery.length >= 2);
        });
    }

    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            chatsVisibleLimit = 40;
            const currentQuery = searchInput ? searchInput.value.trim() : '';
            filterChats(currentQuery, currentQuery.length >= 2);
        });
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadChats);
    }

    const renameBtn = document.getElementById('rename-new-chats-btn');
    const renameBanner = document.getElementById('chats-rename-banner');
    if (renameBtn) {
        renameBtn.addEventListener('click', () => {
            if (renameBtn.disabled) return;
            const origHTML = renameBtn.innerHTML;
            renameBtn.disabled = true;
            renameBtn.innerHTML = '<span>⏳ Renombrando...</span>';
            if (renameBanner) {
                renameBanner.classList.add('hidden');
                renameBanner.innerHTML = '';
            }

            fetch('/api/conversations/rename', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
                .then(res => res.json())
                .then(data => {
                    if (data.error) {
                        showToast(data.error, 'error');
                        return;
                    }
                    const count = data.renamed_count || 0;
                    if (count > 0) {
                        showToast(`✨ ${count} chat${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'} renombrado${count === 1 ? '' : 's'}`, 'success');
                        if (renameBanner && Array.isArray(data.renamed)) {
                            const itemsHtml = data.renamed
                                .map(item => `<li><strong>${escapeHTML(item.title)}</strong>${item.is_subagent ? ' <span class="chat-badge chat-badge-subagent">Subagente</span>' : ''}</li>`)
                                .join('');
                            renameBanner.innerHTML = `
                                <div class="chats-rename-banner-top">
                                    <span>✨ Se renombraron <strong>${count}</strong> chat${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'} (archivados, pines y sin ver intactos):</span>
                                    <button type="button" class="chats-rename-close" aria-label="Cerrar aviso">×</button>
                                </div>
                                <ul class="chats-rename-list">${itemsHtml}</ul>
                            `;
                            renameBanner.classList.remove('hidden');
                            const closeBtn = renameBanner.querySelector('.chats-rename-close');
                            if (closeBtn) {
                                closeBtn.addEventListener('click', () => renameBanner.classList.add('hidden'));
                            }
                        }
                    } else {
                        showToast('✅ Todos tus chats ya tienen título actualizado', 'info');
                    }
                    loadChats();
                })
                .catch(err => {
                    console.error('Error renombrando chats:', err);
                    showToast('Error de conexión al renombrar chats', 'error');
                })
                .finally(() => {
                    renameBtn.disabled = false;
                    renameBtn.innerHTML = origHTML;
                });
        });
    }

    // Carga diferida: no bajar ~2 MB de conversaciones al inicio si el usuario no está en Chats;
    // al entrar o volver a la pestaña tras >10s, actualiza silenciosamente con el estado real en disco.
    const herramientasView = document.getElementById('view-herramientas');
    const toolsBtn = document.querySelector('.nav-tab-btn[data-view="view-herramientas"]');
    const chatsSubBtn = document.getElementById('btn-subview-tools-chats');
    const ensureChatsLoaded = () => {
        if (!chatsLoaded || (Date.now() - lastChatsFetchAt > 10000)) {
            loadChats();
        }
    };
    if (toolsBtn) toolsBtn.addEventListener('click', ensureChatsLoaded);
    if (chatsSubBtn) chatsSubBtn.addEventListener('click', ensureChatsLoaded);
    if (herramientasView && herramientasView.classList.contains('active')) {
        loadChats();
    } else if (container) {
        container.innerHTML = '<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 14px;">Los chats se cargan automáticamente al abrir esta pestaña para ahorrar RAM.</div>';
    }
}

function activateSubtabGroup(config, activeKey, saveState = true) {
    Object.entries(config.panels).forEach(([key, panelId]) => {
        const panel = document.getElementById(panelId);
        const btn = document.getElementById(config.buttons[key]);
        const isActive = key === activeKey;
        if (panel) panel.style.display = isActive ? '' : 'none';
        if (btn) btn.classList.toggle('active', isActive);
    });
    if (saveState) localStorage.setItem(config.storageKey, activeKey);
}

const INGLES_SUBTABS = {
    storageKey: 'vromlix_ingles_subview',
    defaultKey: 'hamlet',
    panels: {
        traductor: 'subview-ingles-traductor',
        clases: 'subview-ingles-clases',
        hamlet: 'subview-ingles-hamlet'
    },
    buttons: {
        traductor: 'btn-subview-ingles-traductor',
        clases: 'btn-subview-ingles-clases',
        hamlet: 'btn-subview-ingles-hamlet'
    }
};

const HERRAMIENTAS_SUBTABS = {
    storageKey: 'vromlix_tools_subview',
    defaultKey: 'chats',
    panels: {
        chats: 'subview-tools-chats',
        prompts: 'subview-tools-prompts'
    },
    buttons: {
        chats: 'btn-subview-tools-chats',
        prompts: 'btn-subview-tools-prompts'
    }
};

window.switchInglesSubview = function(subKey, saveState = true) {
    const key = INGLES_SUBTABS.panels[subKey] ? subKey : INGLES_SUBTABS.defaultKey;
    activateSubtabGroup(INGLES_SUBTABS, key, saveState);
};

window.switchHerramientasSubview = function(subKey, saveState = true) {
    const key = HERRAMIENTAS_SUBTABS.panels[subKey] ? subKey : HERRAMIENTAS_SUBTABS.defaultKey;
    activateSubtabGroup(HERRAMIENTAS_SUBTABS, key, saveState);
};

function initSubnavTabs() {
    window.switchInglesSubview(localStorage.getItem(INGLES_SUBTABS.storageKey) || INGLES_SUBTABS.defaultKey, false);
    window.switchHerramientasSubview(localStorage.getItem(HERRAMIENTAS_SUBTABS.storageKey) || HERRAMIENTAS_SUBTABS.defaultKey, false);
}

// ==========================================
// CLASSES & CHURCH NOTES ENGINE
// ==========================================
function initClasses() {
    const tabsContainer = document.getElementById('dashboard-class-tabs');
    const contentContainer = document.getElementById('class-notes-container');
    const englishContainer = document.getElementById('english-connect-container');
    const psicologiaContainer = document.getElementById('psicologia-notes-container');
    let classesList = [];
    let activeClassIdx = 0;

    function normalizeClassTitle(title) {
        return (title || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function renderMarkdownClassSection(targetContainer, classObj, emptyMsg, pulpitoSubtitle) {
        if (!targetContainer) return;
        targetContainer.innerHTML = '';
        if (!classObj) {
            targetContainer.innerHTML = `<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 10px;">${escapeHTML(emptyMsg)}</div>`;
            return;
        }

        const parsedHTML = parseClassMarkdown(classObj.body);
        const btnId = `btn-pulpito-${normalizeClassTitle(classObj.title).replace(/[^a-z0-9]+/g, '-')}`;
        const headerHTML = `
            <div class="class-notes-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid var(--border-color); flex-wrap: wrap; gap: 8px;">
                <div style="font-weight: 700; font-size: 1.05rem; color: var(--text-primary); display: flex; align-items: center; gap: 8px;">
                    <span>📚</span>
                    <span>${escapeHTML(classObj.title)}</span>
                </div>
                <button id="${btnId}" class="btn-pulpito-action" style="padding: 6px 12px; font-size: 0.82rem; font-weight: 600; background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-primary); border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.2s ease;">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                    <span>Modo Púlpito</span>
                </button>
            </div>
        `;
        targetContainer.innerHTML = `${headerHTML}<div class="class-notes-grid">${parsedHTML}</div>`;

        const btnPulpito = targetContainer.querySelector(`#${btnId}`);
        if (btnPulpito) {
            btnPulpito.addEventListener('click', () => {
                if (typeof window.openPulpitoGeneral === 'function') {
                    window.openPulpitoGeneral(classObj.title, classObj.body, '', pulpitoSubtitle);
                } else {
                    showToast("Modo Púlpito no disponible en este momento", "warning");
                }
            });
        }
    }

    function renderTabs() {
        if (!tabsContainer) return;
        tabsContainer.innerHTML = '';
        classesList.forEach((cls, idx) => {
            const btn = document.createElement('button');
            btn.className = `tab-btn ${idx === activeClassIdx ? 'active' : ''}`;
            btn.textContent = cls.title;
            btn.addEventListener('click', () => {
                activeClassIdx = idx;
                document.querySelectorAll('#dashboard-class-tabs .tab-btn').forEach((b, bIdx) => {
                    b.classList.toggle('active', bIdx === idx);
                });
                renderContent();
            });
            tabsContainer.appendChild(btn);
        });
    }

    function renderContent() {
        renderMarkdownClassSection(
            contentContainer,
            classesList[activeClassIdx],
            'No hay apuntes disponibles.',
            'Clase de Resiliencia / LDS'
        );
    }

    function distributeClasses(allClasses) {
        const churchOnly = [];
        let englishCls = null;
        let psychCls = null;

        (allClasses || []).forEach(cls => {
            const norm = normalizeClassTitle(cls.title);
            if (norm === 'ingles') {
                englishCls = cls;
            } else if (norm === 'psicologia') {
                psychCls = cls;
            } else {
                churchOnly.push(cls);
            }
        });

        classesList = churchOnly;
        if (activeClassIdx >= classesList.length) activeClassIdx = 0;

        renderTabs();
        renderContent();
        renderMarkdownClassSection(englishContainer, englishCls, 'Sin apuntes de EnglishConnect en clases_iglesia.md.', 'EnglishConnect • Apuntes');
        renderMarkdownClassSection(psicologiaContainer, psychCls, 'Sin bitácora de Psicología / Terapia en clases_iglesia.md.', 'Psicología & Terapia • Bitácora');
    }

    function parseClassMarkdown(text) {
        let html = escapeHTML(text);
        
        // 1. Bold: **texto**
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        
        // 2. Links: [texto](url)
        html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');

        // 3. Checkboxes and Lists FIRST (process bullet '*' BEFORE italic to avoid consuming the bullet asterisk)
        html = html.replace(/^\s*-\s+\[[xX]\]\s+(.*?)$/gm, '<div class="checkbox-item"><input type="checkbox" checked disabled> <span>$1</span></div>');
        html = html.replace(/^\s*-\s+\[ \]\s+(.*?)$/gm, '<div class="checkbox-item"><input type="checkbox" disabled> <span>$1</span></div>');
        html = html.replace(/^\s*-\s+(?!<div)(.*?)$/gm, '<li>$1</li>');
        html = html.replace(/^\s*\*\s+(?!<div)(.*?)$/gm, '<li>$1</li>');
        html = html.replace(/^\s*(\d+\.)\s+(.*?)$/gm, '<div class="list-item-numbered"><strong>$1</strong> $2</div>');
        
        // 4. Italic: *texto* (safe after list bullet asterisk is converted to <li>)
        html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

        // 5. Subtitles ### text and #### text
        html = html.replace(/^###\s+(.*?)$/gm, '<h3>$1</h3>');
        html = html.replace(/^####\s+(.*?)$/gm, '<h4>$1</h4>');

        // Blockquotes > text or &gt; text
        html = html.replace(/^(&gt;|>)\s*(.*?)$/gm, '<blockquote>$2</blockquote>');

        // Restore details and summary tags from escaping
        html = html.replace(/&lt;details&gt;/g, '<details>');
        html = html.replace(/&lt;\/details&gt;/g, '</details>');
        html = html.replace(/&lt;summary&gt;/g, '<summary>');
        html = html.replace(/&lt;\/summary&gt;/g, '</summary>');
        html = html.replace(/&lt;b&gt;/g, '<b>');
        html = html.replace(/&lt;\/b&gt;/g, '</b>');

        // Remove line breaks immediately after block elements to prevent duplicate spacing
        html = html.replace(/(<\/li>|<\/div>|<\/h3>|<\/h4>|<\/blockquote>)\s*\n/g, '$1');

        // Newlines to <br>
        html = html.replace(/\n/g, '<br>');
        
        return html;
    }

    function fetchClasses() {
        fetch('/api/classes')
            .then(res => res.json())
            .then(data => {
                distributeClasses(data.classes || []);
            })
            .catch(err => {
                console.warn("API de clases no disponible, usando respaldo PWA:", err);
                if (window.INITIAL_DASHBOARD_DATA && window.INITIAL_DASHBOARD_DATA.classes) {
                    distributeClasses(window.INITIAL_DASHBOARD_DATA.classes);
                } else if (contentContainer) {
                    contentContainer.innerHTML = '<div style="color: var(--accent-danger); font-size: 0.85rem; padding: 10px;">Error al cargar las clases desde clases_iglesia.md</div>';
                }
            });
    }

    function initEnglishNotebook() {
        const tagSelect = document.getElementById('english-note-tag');
        const noteInput = document.getElementById('english-note-input');
        const saveBtn = document.getElementById('english-note-save-btn');
        const micBtn = document.getElementById('english-note-mic-btn');
        const scanBtn = document.getElementById('english-scan-chats-btn');

        async function saveEnglishNote(customSource) {
            if (!noteInput) return;
            const text = noteInput.value.trim();
            if (!text) {
                showToast('Escribe o dicta primero tu apunte de clase.', 'warning');
                return;
            }
            if (saveBtn) saveBtn.disabled = true;
            try {
                const res = await fetch('/api/english/notes/add', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text,
                        tag: tagSelect ? tagSelect.value : 'Pizarrón',
                        source: customSource || 'Libreta Digital'
                    })
                });
                const data = await res.json();
                if (data.success) {
                    noteInput.value = '';
                    showToast('✅ Apunte guardado en Libreta + Obsidian (YAML)', 'success');
                    fetchClasses();
                } else {
                    showToast(data.error || 'No se pudo guardar el apunte', 'error');
                }
            } catch (e) {
                showToast('Error guardando apunte de inglés', 'error');
            } finally {
                if (saveBtn) saveBtn.disabled = false;
            }
        }

        if (saveBtn) saveBtn.addEventListener('click', () => saveEnglishNote('Libreta Digital'));
        if (noteInput) {
            noteInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    saveEnglishNote('Libreta Digital');
                }
            });
        }

        if (scanBtn) {
            scanBtn.addEventListener('click', async () => {
                scanBtn.disabled = true;
                scanBtn.textContent = '⏳ Buscando...';
                try {
                    const res = await fetch('/api/english/notes/scan-chats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
                    const data = await res.json();
                    showToast(`✅ Revisión lista: +${data.added || 0} idea(s) rescatadas de tus chats`, 'success');
                    fetchClasses();
                } catch (e) {
                    showToast('Error revisando chats de Antigravity', 'error');
                } finally {
                    scanBtn.disabled = false;
                    scanBtn.textContent = '🔍 Buscar Ideas en Chats';
                }
            });
        }

        let engRecorder = null;
        let engChunks = [];
        let engRecording = false;
        if (micBtn) {
            micBtn.addEventListener('click', () => {
                if (engRecording && engRecorder) {
                    engRecorder.stop();
                    return;
                }
                if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                    showToast('Micrófono no disponible en este navegador.', 'warning');
                    return;
                }
                navigator.mediaDevices.getUserMedia({ audio: true })
                    .then(stream => {
                        engChunks = [];
                        engRecorder = new MediaRecorder(stream);
                        engRecorder.onstart = () => {
                            engRecording = true;
                            micBtn.classList.add('is-recording');
                            micBtn.textContent = '⏹️ Detener';
                        };
                        engRecorder.ondataavailable = (ev) => {
                            if (ev.data && ev.data.size > 0) engChunks.push(ev.data);
                        };
                        engRecorder.onstop = () => {
                            engRecording = false;
                            micBtn.classList.remove('is-recording');
                            micBtn.textContent = '🎙️ Transcribiendo...';
                            stream.getTracks().forEach(t => t.stop());
                            const blob = new Blob(engChunks, { type: 'audio/webm' });
                            const reader = new FileReader();
                            reader.readAsDataURL(blob);
                            reader.onloadend = () => {
                                fetch('/api/transcribe', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ audio: reader.result, lang: 'es-MX' })
                                })
                                .then(r => r.json())
                                .then(d => {
                                    micBtn.textContent = '🎙️ Voz';
                                    if (d.success && d.text && noteInput) {
                                        noteInput.value = noteInput.value ? `${noteInput.value} ${d.text}` : d.text;
                                        noteInput.focus();
                                        showToast('🎙️ Voz transcrita: revisa y pulsa "+ Anotar"', 'info');
                                    } else {
                                        showToast(d.error || 'No se entendió el audio', 'warning');
                                    }
                                })
                                .catch(() => {
                                    micBtn.textContent = '🎙️ Voz';
                                    showToast('Error transcribiendo audio', 'error');
                                });
                            };
                        };
                        engRecorder.start();
                    })
                    .catch(() => showToast('Permiso de micrófono denegado.', 'warning'));
            });
        }
    }

    fetchClasses();
}

// ==========================================
// SYSTEM PROMPTS ENGINE (10 DOMAIN PROMPTS)
// ==========================================



// =============================================================
// HAMLET MONOLOGUE INTERACTIVE CONTROLLERS
// =============================================================
function openYtSearch(query) {
    const url = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
    window.open(url, '_blank');
}

function toggleMonologoMode(lang) {
    if (lang === 'english') {
        const boxes = document.querySelectorAll('.english-box');
        const btn = document.getElementById('btn-toggle-english');
        let isHidden = false;
        boxes.forEach(b => {
            b.classList.toggle('hidden-lang');
            if (b.classList.contains('hidden-lang')) isHidden = true;
        });
        if (btn) {
            btn.classList.toggle('hidden-mode', isHidden);
            btn.innerHTML = isHidden ? '🙈 Inglés Oculto (Modo Test)' : '👁️ Ocultar/Mostrar Inglés';
        }
        if (typeof showToast === 'function') {
            showToast(isHidden ? 'Texto en Inglés oculto para memorización.' : 'Texto en Inglés visible.');
        }
    } else if (lang === 'spanish') {
        const boxes = document.querySelectorAll('.spanish-box');
        const btn = document.getElementById('btn-toggle-spanish');
        let isHidden = false;
        boxes.forEach(b => {
            b.classList.toggle('hidden-lang');
            if (b.classList.contains('hidden-lang')) isHidden = true;
        });
        if (btn) {
            btn.classList.toggle('hidden-mode', isHidden);
            btn.innerHTML = isHidden ? '🙈 Traducción Oculta' : '🇪🇸 Ocultar/Mostrar Traducción';
        }
        if (typeof showToast === 'function') {
            showToast(isHidden ? 'Traducción en español oculta.' : 'Traducción en español visible.');
        }
    }
}

function copyFullMonologoText() {
    const fullText = `To be, or not to be, that is the question:
Whether 'tis nobler in the mind to suffer
The slings and arrows of outrageous fortune,
Or to take arms against a sea of troubles
And by opposing end them. To die—to sleep,
No more; and by a sleep to say we end
The heart-ache and the thousand natural shocks
That flesh is heir to: 'tis a consummation
Devoutly to be wish'd. To die, to sleep;
To sleep, perchance to dream—ay, there's the rub:
For in that sleep of death what dreams may come
When we have shuffled off this mortal coil,
Must give us pause. There's the respect
That makes calamity of so long life;
For who would bear the whips and scorns of time,
The oppressor's wrong, the proud man's contumely,
The pangs of disprized love, the law's delay,
The insolence of office, and the spurns
That patient merit of the unworthy takes,
When he himself might his quietus make
With a bare bodkin?`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(fullText);
    } else {
        const textarea = document.createElement('textarea');
        textarea.value = fullText;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
    }
    if (typeof showToast === 'function') {
        showToast('¡Monólogo completo copiado al portapapeles!');
    }
}

function copyTextFromElement(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    const text = el.innerText || el.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text);
    }
    if (typeof showToast === 'function') {
        showToast('Texto copiado al portapapeles');
    }
}

// ==========================================
// TRADUCTOR RÁPIDO & INTÉRPRETE EDUCATIVO (STT, TTS, FONÉTICA & EJEMPLOS)
// ==========================================

// =============================================================
// SUBIDA DE AUDIOS POR FRAGMENTOS & SYNC USB (WHATSAPP TAB)
// =============================================================
function initAudioPhoneSync() {
    window.handleAudioFileSelected = async function(fileInput) {
        if (!fileInput.files || !fileInput.files[0]) return;
        const file = fileInput.files[0];
        const statusLabel = document.getElementById('audio-upload-status');

        const CHUNK_SIZE = 5 * 1024 * 1024; // 5 MB por fragmento (compatible con Cloudflare y WebView)
        const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
        const uploadId = 'up_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
        const totalMB = (file.size / (1024 * 1024)).toFixed(1);

        if (statusLabel) {
            statusLabel.textContent = `⏳ Preparando "${file.name}" (${totalMB} MB)...`;
            statusLabel.style.color = 'var(--accent-warning)';
        }

        try {
            for (let i = 0; i < totalChunks; i++) {
                const start = i * CHUNK_SIZE;
                const end = Math.min(file.size, start + CHUNK_SIZE);
                const chunkBlob = file.slice(start, end);

                const percent = Math.round((i / totalChunks) * 100);
                const currentMB = (start / (1024 * 1024)).toFixed(1);
                if (statusLabel) {
                    statusLabel.textContent = `⏳ Subiendo: ${percent}% (${currentMB}/${totalMB} MB) • Parte ${i + 1}/${totalChunks}...`;
                }

                const query = new URLSearchParams({
                    upload_id: uploadId,
                    filename: file.name,
                    chunk_index: i.toString(),
                    total_chunks: totalChunks.toString(),
                    total_size: file.size.toString()
                });

                const res = await fetch(`/api/audio/upload_chunk?${query.toString()}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/octet-stream'
                    },
                    body: chunkBlob
                });

                if (!res.ok) {
                    throw new Error(`Error en servidor (HTTP ${res.status}: ${res.statusText})`);
                }

                const data = await res.json();
                if (!data.success) {
                    throw new Error(data.error || 'Error procesando fragmento en servidor');
                }
            }

            if (statusLabel) {
                statusLabel.textContent = `✅ Audio recibido (${totalMB} MB). Transcribiendo en segundo plano con Gemini/Whisper...`;
                statusLabel.style.color = 'var(--accent-success)';
            }
            showToast(`Grabación recibida (${totalMB} MB). Transcribiendo...`);
        } catch (err) {
            console.error('Error subiendo audio en fragmentos:', err);
            if (statusLabel) {
                statusLabel.textContent = `❌ Error al subir: ${err.message}`;
                statusLabel.style.color = 'var(--accent-danger, #ef4444)';
            }
            showToast(`Error al subir: ${err.message}`, 'error');
        } finally {
            fileInput.value = '';
        }
    };

    window.refreshPhoneSyncStatus = async function() {
        const badge = document.getElementById('phone-sync-badge');
        const btn = document.getElementById('btn-sync-phone-usb');
        if (!badge || !btn) return;
        try {
            const res = await fetch('/api/audio/phone-status');
            if (!res.ok) return;
            const data = await res.json();
            if (!data.connected) {
                badge.textContent = data.state === 'unauthorized' ? 'Autorizar USB' : 'Sin USB';
                btn.title = data.error || 'Conecta el celular por USB para mover audios de /sdcard/Graba/';
            } else if (data.pending_count > 0) {
                const mb = (data.total_bytes / (1024 * 1024)).toFixed(1);
                badge.textContent = `${data.pending_count} (${mb} MB)`;
                btn.title = `${data.pending_count} grabaciones listas en /sdcard/Graba/`;
            } else {
                badge.textContent = '0 nuevas';
                btn.title = 'Celular conectado; sin audios pendientes en /sdcard/Graba/';
            }
        } catch (err) {
            badge.textContent = 'USB';
        }
    };

    window.syncPhoneRecordings = async function() {
        const btn = document.getElementById('btn-sync-phone-usb');
        const statusLabel = document.getElementById('audio-upload-status');
        if (btn) btn.disabled = true;
        if (statusLabel) {
            statusLabel.textContent = '⏳ Revisando celular por USB y verificando SHA-256...';
            statusLabel.style.color = 'var(--accent-warning)';
        }
        try {
            const res = await fetch('/api/audio/sync-phone', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || `Error HTTP ${res.status}`);
            }
            if (statusLabel) {
                statusLabel.textContent = `✅ ${data.message}`;
                statusLabel.style.color = 'var(--accent-success)';
            }
            showToast(data.message);
            if (typeof window.waRefreshCallRecorder === 'function') {
                setTimeout(window.waRefreshCallRecorder, 1500);
            }
            await window.refreshPhoneSyncStatus();
        } catch (err) {
            if (statusLabel) {
                statusLabel.textContent = `❌ ${err.message}`;
                statusLabel.style.color = 'var(--accent-danger, #ef4444)';
            }
            showToast(`USB Sync: ${err.message}`, 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    };


    if (typeof window.refreshPhoneSyncStatus === 'function') {
        setTimeout(window.refreshPhoneSyncStatus, 1200);
    }
}
