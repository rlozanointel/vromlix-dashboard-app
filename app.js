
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
    initTiempo();
    initWhiteboard();
    initTasks();
    initPrayers();
    initClasses();
    initMedia();
    initDownloads();
    initChats();
    initPrompts();
    initTranslator();
    initSubnavTabs();
});

// ==========================================
// MAIN NAVIGATION ENGINE (MENÚS/PÁGINAS UNIFICADAS)
// ==========================================
function initMainNavigation() {
    const navButtons = document.querySelectorAll('.nav-tab-btn');
    const views = document.querySelectorAll('.dashboard-view');
    const savedView = localStorage.getItem('activeDashboardView') || 'view-principal';

    function switchView(viewId) {
        navButtons.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
        });
        views.forEach(v => {
            v.classList.toggle('active', v.id === viewId);
        });
        localStorage.setItem('activeDashboardView', viewId);
    }

    navButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetView = btn.getAttribute('data-view');
            switchView(targetView);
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
// OPEN-METEO WEATHER ENGINE (Puebla - Col. Universidades)
// Latitude: 19.0125, Longitude: -98.2045
// 100% Free, No Key, Rain probability for next 1-2 hours
// ==========================================
function initWeather() {
    const tempEl = document.getElementById('weather-temp');
    const humEl = document.getElementById('weather-humidity');
    const rainEl = document.getElementById('weather-rain');
    if (!tempEl) return;

    const CACHE_KEY = 'vromlix_weather_puebla_cache';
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
                rainEl.title = `Alerta: Alta probabilidad de lluvia (${rainProb}%) en Puebla para las siguientes 1-2 horas`;
            } else {
                rainEl.className = 'weather-rain rain-safe';
                rainEl.title = `Baja probabilidad de lluvia (${rainProb}%) en Puebla para las siguientes 1-2 horas`;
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
        const url = 'https://api.open-meteo.com/v1/forecast?latitude=19.0125&longitude=-98.2045&current=temperature_2m,relative_humidity_2m&hourly=precipitation_probability&timezone=America%2FMexico_City&forecast_hours=3';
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
    setTimeout(initQuickCaptureWidget, 100);

    window.toggleExtraActions = function(index) {
        const el = document.getElementById(`proj-extra-${index}`);
        const btn = document.getElementById(`proj-btn-toggle-${index}`);
        if (!el) return;
        const isHidden = el.classList.toggle('hidden');
        if (btn) btn.textContent = isHidden ? btn.getAttribute('data-show-text') : 'Ocultar tareas ▴';
    };

    function renderProjects() {
        initQuickCaptureWidget();
        const grid = document.getElementById("projects-bento-grid");
        if (!grid) return;
        grid.innerHTML = "";

        const allProjects = tasksState.weekly.antigravity || [];

        // Ensure default is_focus on initial load
        allProjects.forEach(p => {
            if (p.is_focus === undefined) {
                const t = (p.title || "").toLowerCase();
                if (t.includes("mera kirai") || t.includes("postula") || t.includes("nexo")) {
                    p.is_focus = true;
                } else {
                    p.is_focus = false;
                }
            }
        });

        // Update counters
        const totalCount = allProjects.length;
        const focusCount = allProjects.filter(p => p.is_focus && !p.completed).length;

        const totalCounterEl = document.getElementById("projects-total-counter");
        if (totalCounterEl) totalCounterEl.textContent = `${totalCount} proyectos`;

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
            { id: "negocios", label: "Marcas & Difusión", icon: "🚀", class: "cat-biz", placeholder: "+ Añadir a Marcas..." },
            { id: "carrera", label: "Software & Nuevos Negocios", icon: "💼", class: "cat-career", placeholder: "+ Añadir a Software..." },
            { id: "tech", label: "Sistemas & Ecosistema Tech", icon: "🛠️", class: "cat-tech", placeholder: "+ Añadir a Tech..." },
            { id: "fe", label: "Personas, Hogar & Fe", icon: "🏛️", class: "cat-faith", placeholder: "+ Añadir a Personas..." }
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
                        // 1. Create card
                        if (!tasksState.weekly.antigravity) tasksState.weekly.antigravity = [];
                        const newProj = {
                            time: "",
                            title: title,
                            details: "",
                            action_items: "",
                            completed: false,
                            category: cat.id,
                            is_focus: currentProjectScope === "focus"
                        };
                        tasksState.weekly.antigravity.unshift(newProj);
                        pendingEditProject = { catId: cat.id, projectRef: newProj };
                        quickInput.value = "";
                        saveTasks();
                        renderWeeklyTasks();
                        showToast(`"${title}" añadido. Presiona Enter para abrir y editar 📝`, "success");
                    } else {
                        // 2. Empty input + Enter pressed -> Open card if pending
                        if (pendingEditProject && pendingEditProject.catId === cat.id) {
                            e.preventDefault();
                            const targetRef = pendingEditProject.projectRef;
                            pendingEditProject = null;
                            const origIdx = tasksState.weekly.antigravity.indexOf(targetRef);
                            if (origIdx !== -1) {
                                openTaskModal("antigravity", origIdx);
                            }
                        }
                    }
                } else if (e.key === "Escape") {
                    pendingEditProject = null;
                    quickInput.classList.remove("awaiting-edit-enter");
                    quickInput.placeholder = cat.placeholder;
                    quickInput.blur();
                } else {
                    // Typing any other key resets pendingEditProject
                    if (pendingEditProject && pendingEditProject.catId === cat.id) {
                        pendingEditProject = null;
                        quickInput.classList.remove("awaiting-edit-enter");
                        quickInput.placeholder = cat.placeholder;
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

        // Parse action items
        const rawLines = (proj.action_items || "")
            .split("\n")
            .map(l => l.trim())
            .filter(l => l.length > 0);

        const card = document.createElement("div");
        card.className = `project-bento-card ${catMeta.class} ${proj.completed ? "completed" : ""} ${proj.is_focus ? "is-focus" : ""}`;
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.setAttribute("aria-label", `Abrir proyecto ${proj.title || ''}`);
        card.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                if (e.target === card || e.target.classList.contains("proj-card-title") || e.target.classList.contains("proj-card-body")) {
                    e.preventDefault();
                    openTaskModal("antigravity", origIdx);
                }
            }
        });

        // Top Header: Tag + Controls (Star, Delete)
        const cardHeader = document.createElement("div");
        cardHeader.className = "proj-card-header";

        const tag = document.createElement("span");
        tag.className = `proj-cat-tag ${catMeta.class}`;
        tag.textContent = catMeta.label;

        const headerActions = document.createElement("div");
        headerActions.className = "proj-header-actions";

        const starBtn = document.createElement("button");
        starBtn.className = `btn-proj-star ${proj.is_focus ? "active" : ""}`;
        starBtn.title = proj.is_focus ? "Quitar de Foco Semanal" : "Marcar como Foco Semanal ⭐";
        starBtn.innerHTML = proj.is_focus ? "⭐" : "☆";
        starBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            proj.is_focus = !proj.is_focus;
            saveTasks();
            renderWeeklyTasks();
            showToast(proj.is_focus ? `"${proj.title}" añadido al Foco Semanal ⭐` : `Quitado del Foco`, "success");
        });

        const delBtn = document.createElement("button");
        delBtn.className = "btn-proj-delete";
        delBtn.title = "Eliminar proyecto";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (confirm(`¿Eliminar el proyecto "${proj.title}"?`)) {
                tasksState.weekly.antigravity.splice(origIdx, 1);
                saveTasks();
                renderWeeklyTasks();
                showToast("Proyecto eliminado", "success");
            }
        });

        headerActions.appendChild(starBtn);
        headerActions.appendChild(delBtn);
        cardHeader.appendChild(tag);
        cardHeader.appendChild(headerActions);
        card.appendChild(cardHeader);

        // Card Body
        const cardBody = document.createElement("div");
        cardBody.className = "proj-card-body";

        // Title & Checkbox
        const titleRow = document.createElement("div");
        titleRow.className = "proj-title-row";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "task-checkbox";
        chk.checked = !!proj.completed;
        chk.addEventListener("click", (e) => {
            e.stopPropagation();
            proj.completed = !proj.completed;
            saveTasks();
            renderWeeklyTasks();
        });

        const titleText = document.createElement("h3");
        titleText.className = "proj-card-title";
        titleText.textContent = proj.title || "Sin Título";

        titleRow.appendChild(chk);
        titleRow.appendChild(titleText);
        cardBody.appendChild(titleRow);

        if (proj.details && proj.details.trim() !== "") {
            const detailsP = document.createElement("p");
            detailsP.className = "proj-card-details";
            detailsP.textContent = proj.details;
            cardBody.appendChild(detailsP);
        }

        // Action Items Box & Next Action
        if (rawLines.length > 0) {
            const nextActionBox = document.createElement("div");
            nextActionBox.className = "proj-next-action-box";

            const cleanFirstLine = rawLines[0].replace(/^[\*\•\-\s]+/, "");
            nextActionBox.innerHTML = `
                <div class="next-action-header">
                    <span class="next-action-label">👉 PRÓXIMA ACCIÓN:</span>
                    <span class="proj-task-count-badge">${rawLines.length} pendientes</span>
                </div>
                <div class="next-action-text">${escapeHTML(cleanFirstLine)}</div>
            `;
            cardBody.appendChild(nextActionBox);

            // Reclamo visual banner if present in action_items
            if ((proj.action_items || "").includes("⚠️ RECLAMO")) {
                const reclamoBox = document.createElement("div");
                reclamoBox.className = "proj-reclamo-banner";
                reclamoBox.innerHTML = `<span>⚠️ Reclamo al Chat registrado (Toca para leer)</span>`;
                reclamoBox.addEventListener("click", (e) => {
                    e.stopPropagation();
                    openTaskModal("antigravity", origIdx);
                });
                cardBody.appendChild(reclamoBox);
            }

            if (rawLines.length > 1) {
                const extraBox = document.createElement("div");
                extraBox.className = "proj-extra-actions-box hidden";
                extraBox.id = `proj-extra-${origIdx}`;

                const extraList = document.createElement("ul");
                extraList.className = "proj-extra-list";
                rawLines.slice(1).forEach(itemLine => {
                    const li = document.createElement("li");
                    const cleanText = itemLine.replace(/^[\*\•\-\s]+/, "");
                    if (cleanText.includes("⚠️ RECLAMO")) {
                        li.className = "item-reclamo-highlight";
                        li.innerHTML = `<strong>${escapeHTML(cleanText)}</strong>`;
                    } else if (cleanText.includes("📋 MENSAJE")) {
                        li.className = "item-msg-highlight";
                        li.innerHTML = `<strong>${escapeHTML(cleanText)}</strong>`;
                    } else {
                        li.textContent = cleanText;
                    }
                    extraList.appendChild(li);
                });
                extraBox.appendChild(extraList);
                cardBody.appendChild(extraBox);

                const toggleBtn = document.createElement("button");
                toggleBtn.className = "proj-toggle-btn";
                toggleBtn.id = `proj-btn-toggle-${origIdx}`;
                toggleBtn.setAttribute("data-show-text", `Ver ${rawLines.length - 1} pendientes más ▾`);
                toggleBtn.textContent = `Ver ${rawLines.length - 1} pendientes más ▾`;
                toggleBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    window.toggleExtraActions(origIdx);
                });
                cardBody.appendChild(toggleBtn);
            }
        } else {
            const emptyAction = document.createElement("div");
            emptyAction.className = "proj-empty-action";
            emptyAction.textContent = "Sin tareas pendientes. Toca para redactar.";
            cardBody.appendChild(emptyAction);
        }

        card.appendChild(cardBody);

        // Card Footer / Edit Button
        const cardFooter = document.createElement("div");
        cardFooter.className = "proj-card-footer";
        const editBtn = document.createElement("button");
        editBtn.className = "btn-edit-proj";
        editBtn.innerHTML = `📝 Editar / Ver todo`;
        editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openTaskModal("antigravity", origIdx);
        });
        cardFooter.appendChild(editBtn);
        card.appendChild(cardFooter);

        // Clicking card also opens modal
        card.addEventListener("click", (e) => {
            if (e.target.closest("button") || e.target.classList.contains("task-checkbox")) return;
            openTaskModal("antigravity", origIdx);
        });

        return card;
    }

    function createCompactProjectStrip(proj, origIdx, cat) {
        const strip = document.createElement("div");
        strip.className = `proj-compact-strip ${proj.completed ? "completed" : ""}`;
        strip.tabIndex = 0;
        strip.setAttribute("role", "button");
        strip.setAttribute("aria-label", `Abrir proyecto ${proj.title || ''}`);
        strip.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
                if (e.target === strip || e.target.classList.contains("compact-title") || e.target.classList.contains("compact-left")) {
                    e.preventDefault();
                    openTaskModal("antigravity", origIdx);
                }
            }
        });

        // Parse action items count
        const rawLines = (proj.action_items || "")
            .split("\n")
            .map(l => l.trim())
            .filter(l => l.length > 0);

        // Left: checkbox + dot + title
        const leftBox = document.createElement("div");
        leftBox.className = "compact-left";

        const chk = document.createElement("input");
        chk.type = "checkbox";
        chk.className = "task-checkbox";
        chk.checked = !!proj.completed;
        chk.addEventListener("click", (e) => {
            e.stopPropagation();
            proj.completed = !proj.completed;
            saveTasks();
            renderWeeklyTasks();
        });

        const dot = document.createElement("span");
        dot.className = `compact-dot ${cat.class}`;

        const titleSpan = document.createElement("span");
        titleSpan.className = "compact-title";
        titleSpan.textContent = proj.title || "Sin título";

        leftBox.appendChild(chk);
        leftBox.appendChild(dot);
        leftBox.appendChild(titleSpan);

        // Right: count pill + Star + Edit + Delete
        const rightBox = document.createElement("div");
        rightBox.className = "compact-right";

        if (rawLines.length > 0) {
            const countPill = document.createElement("span");
            countPill.className = "compact-count-pill";
            countPill.textContent = `${rawLines.length} pend.`;
            rightBox.appendChild(countPill);
        }

        if ((proj.action_items || "").includes("⚠️ RECLAMO")) {
            const reclamoPill = document.createElement("span");
            reclamoPill.className = "compact-reclamo-pill";
            reclamoPill.textContent = "⚠️ Reclamo";
            rightBox.appendChild(reclamoPill);
        }

        const starBtn = document.createElement("button");
        starBtn.className = `btn-compact-star ${proj.is_focus ? "active" : ""}`;
        starBtn.title = proj.is_focus ? "Quitar de Foco" : "Poner en Marcha ⭐";
        starBtn.textContent = proj.is_focus ? "⭐" : "☆";
        starBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            proj.is_focus = !proj.is_focus;
            saveTasks();
            renderWeeklyTasks();
            showToast(proj.is_focus ? `"${proj.title}" puesto En Marcha ⭐` : `Movido a Reserva`, "success");
        });

        const editBtn = document.createElement("button");
        editBtn.className = "btn-compact-edit";
        editBtn.title = "Editar / Ver detalles";
        editBtn.textContent = "✏️";
        editBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openTaskModal("antigravity", origIdx);
        });

        const delBtn = document.createElement("button");
        delBtn.className = "btn-compact-del";
        delBtn.title = "Eliminar";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (confirm(`¿Eliminar el proyecto "${proj.title}"?`)) {
                tasksState.weekly.antigravity.splice(origIdx, 1);
                saveTasks();
                renderWeeklyTasks();
                showToast("Proyecto eliminado", "success");
            }
        });

        rightBox.appendChild(starBtn);
        rightBox.appendChild(editBtn);
        rightBox.appendChild(delBtn);

        strip.appendChild(leftBox);
        strip.appendChild(rightBox);

        // Clicking strip body opens modal
        strip.addEventListener("click", (e) => {
            if (e.target.closest("button") || e.target.classList.contains("task-checkbox")) return;
            openTaskModal("antigravity", origIdx);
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
    let datePresetNull = false;
    let currentMovieStatus = 'Unstarted';
    let currentSeriesIntent = 'unstarted';
    let advancedStatusTouched = false;
    let smartCheckSeq = 0;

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

    function formatShortSpanishDate(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
        return `${d.getDate()} ${months[d.getMonth()]}`;
    }

    function closeConfirmModal() {
        if (confirmModal) confirmModal.classList.add('hidden');
        pendingConfirmItem = null;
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
            const labelDate = dateMode === 'yesterday' ? 'ayer' : 'hoy';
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
        const display = item['Spanish Title'] && item['Spanish Title'] !== item['Official Title']
            ? `${item['Official Title']} (${item['Spanish Title']})`
            : (item['Official Title'] || 'Título');
        confirmText.textContent = `¿Quieres marcar que viste "${display}" hoy (${formatShortSpanishDate(0)})?`;
        if (yesterdayConfirmBtn) yesterdayConfirmBtn.textContent = `Ayer (${formatShortSpanishDate(-1)})`;
        if (okConfirmBtn) okConfirmBtn.textContent = `Sí, hoy (${formatShortSpanishDate(0)})`;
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
                        smartPanel.innerHTML = `<div style="color: var(--accent-warning);">No se encontró información para ${escapeHTML(ids[0])}.</div>`;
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
            imdbBtn.innerHTML = '🌐';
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
    initEnglishNotebook();
}

// ==========================================
// SYSTEM PROMPTS ENGINE (10 DOMAIN PROMPTS)
// ==========================================
function initPrompts() {
    const container = document.getElementById('prompts-container');
    const searchInput = document.getElementById('prompt-search-input');
    let promptsList = [];

    function renderPrompts(filter = '') {
        container.innerHTML = '';
        const q = filter.toLowerCase().trim();
        const filtered = promptsList.filter(p => 
            p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q)
        );

        if (filtered.length === 0) {
            container.innerHTML = '<div style="color: hsl(220, 15%, 50%); font-size: 0.85rem; padding: 10px;">Ningún prompt coincide con la búsqueda.</div>';
            return;
        }

        filtered.forEach((prompt) => {
            const card = document.createElement('div');
            card.className = 'prompt-group-card';
            card.style.cssText = 'padding: 0; overflow: hidden; border-radius: 12px; margin-bottom: 12px; border: 1px solid var(--border-color); background: var(--bg-card);';

            const isIndexCard = (prompt.title || '').includes('ÍNDICE');
            const cleanBody = (prompt.body || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            const previewText = isIndexCard 
                ? 'Despliega para ver la lista interactiva de los 10 dominios y chats absorbidos.'
                : (cleanBody.substring(0, 90) + (cleanBody.length > 90 ? '...' : ''));

            const header = document.createElement('div');
            header.style.cssText = 'padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; user-select: none; background: var(--bg-subtle); transition: background 0.2s;';
            header.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 2px; flex: 1; padding-right: 12px;">
                    <span style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary);">${prompt.title}</span>
                    <span style="font-size: 0.78rem; color: var(--text-muted); font-family: monospace;">${previewText}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    ${!isIndexCard ? `
                    <button class="btn-copy-prompt" style="padding: 4px 10px; font-size: 0.8rem; display: flex; align-items: center; gap: 4px; border: 1px solid var(--border-color); border-radius: 6px; background: var(--bg-card); color: var(--text-primary); cursor: pointer;">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>
                        <span>Copiar Prompt</span>
                    </button>` : ''}
                    <svg class="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="transition: transform 0.3s; color: var(--text-muted);"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </div>
            `;

            const copyBtn = header.querySelector('.btn-copy-prompt');
            if (copyBtn) {
                copyBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(prompt.body)
                        .then(() => {
                            copyBtn.style.borderColor = 'var(--accent-success)';
                            copyBtn.style.color = 'var(--accent-success)';
                            copyBtn.querySelector('span').textContent = '¡Copiado!';
                            showToast(`Prompt copiado: "${prompt.title}"`);
                            setTimeout(() => {
                                copyBtn.style.borderColor = 'var(--border-color)';
                                copyBtn.style.color = 'var(--text-primary)';
                                copyBtn.querySelector('span').textContent = 'Copiar Prompt';
                            }, 2000);
                        });
                });
            }

            const body = document.createElement('div');
            body.className = 'card-body';
            body.style.cssText = 'max-height: 0; overflow: hidden; transition: max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1); background: var(--bg-page);';

            const content = document.createElement('div');
            content.style.cssText = 'padding: 16px; border-top: 1px solid var(--border-color); font-family: sans-serif; font-size: 0.88rem; color: var(--text-primary); line-height: 1.5; word-break: break-word;';
            if (prompt.body && (prompt.body.includes('<details') || prompt.body.includes('<summary') || prompt.body.includes('<ul') || prompt.body.includes('<div'))) {
                content.style.whiteSpace = 'normal';
                content.innerHTML = prompt.body;
            } else {
                content.style.fontFamily = 'monospace';
                content.style.fontSize = '0.85rem';
                content.style.whiteSpace = 'pre-wrap';
                content.innerHTML = escapeHTML(prompt.body);
            }

            body.appendChild(content);
            card.appendChild(header);
            card.appendChild(body);
            container.appendChild(card);

            header.addEventListener('click', (e) => {
                if (e.target.closest('.btn-copy-prompt')) return;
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

    fetch('/api/prompts')
        .then(res => res.json())
        .then(data => {
            promptsList = data.prompts || [];
            renderPrompts();
        })
        .catch(err => {
            console.warn("API de prompts no disponible, usando respaldo PWA:", err);
            if (window.INITIAL_DASHBOARD_DATA && window.INITIAL_DASHBOARD_DATA.prompts) {
                promptsList = window.INITIAL_DASHBOARD_DATA.prompts;
                renderPrompts();
            } else {
                container.innerHTML = '<div style="color: var(--accent-danger); font-size: 0.85rem; padding: 10px;">Error al cargar los prompts de sistema desde prompts_sistema_chats_especializados.md</div>';
            }
        });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            renderPrompts(e.target.value);
        });
    }
}


// Carisma & Música/Focus migrados a Obsidian: 05_docs/41_Psicologia_y_Mente/GUIA_Carisma_y_Comunicacion_Vanessa_Van_Edwards.md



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
function initTranslator() {
    const inputArea = document.getElementById('translator-input');
    const translateBtn = document.getElementById('trigger-translate-btn');
    const micBtn = document.getElementById('translator-mic-btn');
    const micStatusLabel = document.getElementById('mic-status-label');
    const clearBtn = document.getElementById('clear-translator-btn');
    const directionSelect = document.getElementById('translator-direction');
    const charCounter = document.getElementById('char-counter');
    
    const resultsGrid = document.getElementById('translator-results-grid');
    const langBadge = document.getElementById('translation-lang-badge');
    const translatedTextDisplay = document.getElementById('translated-text-display');
    const phoneticDisplay = document.getElementById('phonetic-display');
    const explanationDisplay = document.getElementById('explanation-display');
    const examplesDisplay = document.getElementById('examples-list-display');
    const historyListDisplay = document.getElementById('translator-history-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');

    const playAudioBtn = document.getElementById('play-audio-btn');
    const playSlowAudioBtn = document.getElementById('play-slow-audio-btn');
    const copyTranslationBtn = document.getElementById('copy-translation-btn');

    let isRecording = false;
    let recognition = null;
    let currentTranslationState = null;
    let historyState = JSON.parse(localStorage.getItem('vromlix_translator_history') || '[]');

    // TRADUCCIÓN AUTOMÁTICA AL ESCRIBIR (DEBOUNCE DE 400MS)
    const debouncedAutoTranslate = debounce(() => {
        if (inputArea && inputArea.value.trim().length > 0) {
            performTranslation(true);
        }
    }, 400);

    if (inputArea && charCounter) {
        inputArea.addEventListener('input', () => {
            charCounter.textContent = `${inputArea.value.length} caracteres`;
            if (inputArea.value.trim().length > 0) {
                debouncedAutoTranslate();
            } else if (resultsGrid) {
                resultsGrid.classList.add('hidden');
            }
        });
    }

    if (clearBtn && inputArea) {
        clearBtn.addEventListener('click', () => {
            inputArea.value = '';
            charCounter.textContent = '0 caracteres';
            if (resultsGrid) resultsGrid.classList.add('hidden');
        });
    }

    if (directionSelect) {
        directionSelect.addEventListener('change', () => {
            if (inputArea && inputArea.value.trim().length > 0) {
                performTranslation(false);
            }
        });
    }

    // GRABACIÓN NATIVA DE MICRÓFONO (HTML5 MediaRecorder + Server /api/transcribe)
    let mediaRecorder = null;
    let audioChunks = [];

    if (micBtn) {
        micBtn.addEventListener('click', () => {
            if (isRecording && mediaRecorder) {
                mediaRecorder.stop();
                return;
            }

            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                showToast('Tu navegador no soporta captura de micrófono.', 'warning');
                return;
            }

            navigator.mediaDevices.getUserMedia({ audio: true })
                .then(stream => {
                    audioChunks = [];
                    mediaRecorder = new MediaRecorder(stream);

                    mediaRecorder.onstart = () => {
                        isRecording = true;
                        micBtn.classList.add('recording');
                        micStatusLabel.textContent = '🔴 Grabando... Haz clic para finalizar y traducir';
                        showToast('Habla claro por tu micrófono/audífonos. Haz clic de nuevo al terminar.', 'info');
                    };

                    mediaRecorder.ondataavailable = (e) => {
                        if (e.data && e.data.size > 0) {
                            audioChunks.push(e.data);
                        }
                    };

                    mediaRecorder.onstop = () => {
                        isRecording = false;
                        micBtn.classList.remove('recording');
                        micStatusLabel.textContent = 'Hablar por Micrófono';
                        stream.getTracks().forEach(track => track.stop());

                        if (audioChunks.length === 0) return;

                        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                        const reader = new FileReader();
                        reader.readAsDataURL(audioBlob);
                        reader.onloadend = () => {
                            const base64Audio = reader.result;
                            const dir = directionSelect ? directionSelect.value : 'auto';
                            const targetLang = dir === 'es_en' ? 'es-ES' : 'en-US';

                            micStatusLabel.textContent = 'Transcribiendo voz...';
                            fetch('/api/transcribe', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ audio: base64Audio, lang: targetLang })
                            })
                            .then(res => res.json())
                            .then(data => {
                                micStatusLabel.textContent = 'Hablar por Micrófono';
                                if (data.success && data.text) {
                                    if (inputArea) inputArea.value = data.text;
                                    if (charCounter) charCounter.textContent = `${data.text.length} caracteres`;
                                    performTranslation(false);
                                } else {
                                    showToast(data.error || 'No se logró interpretar el audio. Intenta de nuevo.', 'warning');
                                }
                            })
                            .catch(err => {
                                micStatusLabel.textContent = 'Hablar por Micrófono';
                                console.error('Error enviando audio:', err);
                                showToast('Error al procesar audio en el servidor.', 'warning');
                            });
                        };
                    };

                    mediaRecorder.start();
                })
                .catch(err => {
                    console.error('getUserMedia error:', err);
                    showToast('⚠️ Permiso de micrófono denegado. Haz clic en el candado de la URL y activa el Micrófono.', 'warning');
                });
        });
    }

    function performTranslation(isAuto = false) {
        if (!inputArea || !inputArea.value.trim()) {
            if (!isAuto) showToast('Por favor escribe o habla una frase para traducir.', 'warning');
            return;
        }

        const queryText = inputArea.value.trim();
        const direction = directionSelect ? directionSelect.value : 'auto';

        if (translateBtn && !isAuto) {
            translateBtn.classList.add('loading');
            translateBtn.disabled = true;
        }

        fetch('/api/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: queryText, direction: direction })
        })
        .then(res => res.json())
        .then(data => {
            if (translateBtn) {
                translateBtn.classList.remove('loading');
                translateBtn.disabled = false;
            }
            if (data.error) {
                if (!isAuto) showToast(data.error, 'warning');
                return;
            }
            renderTranslationResults(data, isAuto);
            addToHistory(data.original, data.translated, data.target_lang, isAuto);
        })
        .catch(err => {
            if (translateBtn) {
                translateBtn.classList.remove('loading');
                translateBtn.disabled = false;
            }
            console.error('Error traduciendo:', err);
        });
    }

    if (translateBtn) translateBtn.addEventListener('click', performTranslation);

    if (inputArea) {
        inputArea.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                e.preventDefault();
                performTranslation();
            }
        });
    }

    function renderTranslationResults(data, isAuto = false) {
        currentTranslationState = data;
        if (resultsGrid) resultsGrid.classList.remove('hidden');

        if (langBadge) {
            langBadge.textContent = data.target_lang === 'es' ? '🇺🇸 Inglés ➔ 🇲🇽 Español' : '🇲🇽 Español ➔ 🇺🇸 Inglés';
        }

        if (translatedTextDisplay) {
            translatedTextDisplay.textContent = data.translated;
        }

        if (phoneticDisplay) {
            phoneticDisplay.textContent = data.phonetic ? `[ ${data.phonetic} ]` : '[ Pronunciación similar a la escrita ]';
        }

        if (explanationDisplay) {
            explanationDisplay.innerHTML = escapeHTML(data.explanation || '💡 Traducción clara y directa.').replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
        }

        if (examplesDisplay) {
            examplesDisplay.innerHTML = '';
            if (data.examples && data.examples.length > 0) {
                data.examples.forEach(ex => {
                    const exCard = document.createElement('div');
                    exCard.className = 'example-sentence-card';
                    exCard.innerHTML = `
                        <div class="example-source">
                            <span>${escapeHTML(ex.source)}</span>
                            <button class="btn-icon-audio" onclick="speakText('${escapeHTML(ex.source).replace(/'/g, "\\'")}', '${data.source_lang === 'es' ? 'es-ES' : 'en-US'}')">🔊</button>
                        </div>
                        <div class="example-target">➔ ${escapeHTML(ex.target)}</div>
                    `;
                    examplesDisplay.appendChild(exCard);
                });
            } else {
                examplesDisplay.innerHTML = '<div class="no-examples-text" style="color: var(--text-muted); font-size: 0.85rem; padding: 8px;">Traducción directa. Presta atención a la pronunciación fonética arriba.</div>';
            }
        }

        if (!isAuto) {
            speakText(data.translated, data.target_lang === 'es' ? 'es-ES' : 'en-US');
        }
    }

    function speakText(textToSpeak, langCode = 'en-US', rate = 1.0) {
        if (!textToSpeak) return;

        if (window.currentTtsAudio) {
            window.currentTtsAudio.pause();
            window.currentTtsAudio = null;
        }

        const cleanLang = langCode.startsWith('es') ? 'es' : 'en';
        const ttsUrl = `/api/tts?text=${encodeURIComponent(textToSpeak)}&lang=${cleanLang}`;
        const audio = new Audio(ttsUrl);
        window.currentTtsAudio = audio;

        audio.play().catch(err => {
            console.warn('Fallback a WebSpeech API:', err);
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
                const utterance = new SpeechSynthesisUtterance(textToSpeak);
                utterance.lang = langCode;
                utterance.rate = rate;
                window.speechSynthesis.speak(utterance);
            }
        });
    }

    window.speakText = speakText;

    if (playAudioBtn) {
        playAudioBtn.addEventListener('click', () => {
            if (currentTranslationState) {
                speakText(currentTranslationState.translated, currentTranslationState.target_lang === 'es' ? 'es-ES' : 'en-US', 1.0);
            }
        });
    }

    if (playSlowAudioBtn) {
        playSlowAudioBtn.addEventListener('click', () => {
            if (currentTranslationState) {
                speakText(currentTranslationState.translated, currentTranslationState.target_lang === 'es' ? 'es-ES' : 'en-US', 0.6);
            }
        });
    }

    if (copyTranslationBtn) {
        copyTranslationBtn.addEventListener('click', () => {
            if (currentTranslationState && currentTranslationState.translated) {
                navigator.clipboard.writeText(currentTranslationState.translated).then(() => {
                    showToast('Traducción copiada al portapapeles', 'success');
                });
            }
        });
    }

    function addToHistory(original, translated, targetLang, isAuto = false) {
        if (!original) return;
        const cleanOrig = original.trim();
        if (cleanOrig.length < 2) return;

        const currLower = cleanOrig.toLowerCase();

        // If history has existing items, check if top item is a prefix of current phrase being typed
        if (historyState.length > 0) {
            const topLower = historyState[0].original.trim().toLowerCase();
            // If user is actively extending/modifying the top phrase (e.g. "no" -> "no cap"), update top entry!
            if (currLower.startsWith(topLower) || topLower.startsWith(currLower)) {
                historyState[0] = { original: cleanOrig, translated, targetLang, timestamp: Date.now() };
                localStorage.setItem('vromlix_translator_history', JSON.stringify(historyState));
                renderHistory();
                return;
            }
        }

        // Add new unique phrase to top of history
        historyState = historyState.filter(h => h.original.toLowerCase() !== currLower);
        historyState.unshift({ original: cleanOrig, translated, targetLang, timestamp: Date.now() });
        if (historyState.length > 20) historyState.pop();
        localStorage.setItem('vromlix_translator_history', JSON.stringify(historyState));
        renderHistory();
    }

    function renderHistory() {
        if (!historyListDisplay) return;
        historyListDisplay.innerHTML = '';
        
        // Clean out any legacy invalid items from history
        historyState = historyState.filter(item => item && item.original && item.original.trim().length >= 2);

        if (historyState.length === 0) {
            historyListDisplay.innerHTML = '<span style="font-size: 0.85rem; color: hsl(220, 15%, 50%); padding: 6px;">Sin búsquedas recientes.</span>';
            return;
        }

        historyState.forEach(item => {
            const chip = document.createElement('button');
            chip.className = 'history-chip';
            chip.innerHTML = `<span>${escapeHTML(item.original)}</span> <small style="opacity:0.7;">➔ ${escapeHTML(item.translated)}</small>`;
            chip.addEventListener('click', () => {
                if (inputArea) inputArea.value = item.original;
                performTranslation(false);
            });
            historyListDisplay.appendChild(chip);
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            historyState = [];
            localStorage.removeItem('vromlix_translator_history');
            renderHistory();
            showToast('Historial limpiado');
        });
    }

    window.toggleTranslatorDetail = function(cardId) {
        const card = document.getElementById(cardId);
        const btnId = `toggle-${cardId.replace('-card', '')}-btn`;
        const btn = document.getElementById(btnId);
        if (!card) return;
        const isHidden = card.classList.toggle('hidden');
        if (btn) btn.classList.toggle('active', !isHidden);
    };

    renderHistory();
}

// ==========================================
// TIEMPO ENGINE (STOPWATCH, ACTIVIDADES & DESCANSO)
// Reboot-resilient, SQLite-backed, 25-45m Deep Work Pomodoro,
// Street / Errands, Leisure, Sleep & Wake 1-click tracking.
// ==========================================
function initTiempo() {
    const timerDisplay = document.getElementById('timer-display');
    const timerSublabel = document.getElementById('timer-sublabel');
    const heroCard = document.getElementById('tiempo-hero-card');
    const activeBadge = document.getElementById('active-phase-badge');
    const phaseDot = document.getElementById('tiempo-phase-dot');
    const pomodoroFill = document.getElementById('pomodoro-fill');
    const pomodoroAlert = document.getElementById('pomodoro-alert');

    // Stat Elements
    const statNetWork = document.getElementById('stat-net-work');
    const bulletWorkMeasure = document.getElementById('bullet-work-measure');
    const statWorkEff = document.getElementById('stat-work-efficiency');
    const statTotalPauses = document.getElementById('stat-total-pauses');
    const statPauseCount = document.getElementById('stat-pause-count');
    const statTotalStreet = document.getElementById('stat-total-street');
    const statStreetCount = document.getElementById('stat-street-count');
    const statLastSleep = document.getElementById('stat-last-sleep');

    // List & Table Elements
    const pausesList = document.getElementById('pauses-breakdown-list');
    const streetList = document.getElementById('street-breakdown-list');
    const historyBody = document.getElementById('tiempo-history-body');

    let currentServerState = null;
    let localTickInterval = null;

    const PHASE_CONFIG = {
        'trabajo': { title: 'Foco', class: 'phase-trabajo', color: 'var(--accent-primary)', sub: 'Enfoque profundo' },
        'foco': { title: 'Foco', class: 'phase-trabajo', color: 'var(--accent-primary)', sub: 'Enfoque profundo' },
        'pausa': { title: 'Pausa', class: 'phase-pausa', color: 'var(--accent-warning)', sub: 'Recuperación' },
        'cocinar': { title: 'Cocinar', class: 'phase-cocinar', color: '#f97316', sub: 'Preparar comida' },
        'comida': { title: 'Comer', class: 'phase-comida', color: '#a855f7', sub: 'Alimentos' },
        'bano': { title: 'Baño', class: 'phase-bano', color: '#06b6d4', sub: 'Aseo personal' },
        'descanso': { title: 'Siesta', class: 'phase-descanso', color: '#14b8a6', sub: 'Descanso' },
        'calle': { title: 'Calle', class: 'phase-calle', color: '#ea580c', sub: 'Salida' },
        'ocio': { title: 'Ocio', class: 'phase-ocio', color: '#ef4444', sub: 'Videos y entretenimiento' },
        'espiritual': { title: 'Mormón', class: 'phase-espiritual', color: '#38bdf8', sub: 'Lectura y reflexión' },
        'lavar': { title: 'Lavar', class: 'phase-lavar', color: '#0ea5e9', sub: 'Lavar ropa y pendientes' },
        'casa': { title: 'Casa', class: 'phase-casa', color: '#10b981', sub: 'Mantenimiento y quehaceres' },
        'dormir': { title: 'Dormir', class: 'phase-dormir', color: '#6366f1', sub: 'Sueño nocturno' },
        'detenido': { title: 'Detenido', class: 'phase-detenido', color: 'var(--text-muted)', sub: 'Reloj parado' }
    };

    function formatSecs(sec) {
        if (!sec || sec < 0) return '00:00:00';
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function formatShortSecs(sec) {
        if (!sec || sec <= 0) return '0m';
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        if (h > 0) return `${h}h ${m}m`;
        return `${m}m`;
    }

    const navTabTiempo = document.querySelector('.nav-tab-btn[data-view="view-tiempo"]');

    let _lastFaviconColor = null;
    function updateDynamicFavicon(color) {
        const targetColor = color || '#374151';
        if (targetColor === _lastFaviconColor) return;
        _lastFaviconColor = targetColor;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, 32, 32);
            ctx.beginPath();
            ctx.arc(16, 16, 14, 0, 2 * Math.PI);
            ctx.fillStyle = targetColor;
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = '#ffffff';
            ctx.stroke();
            let link = document.querySelector("link[rel*='icon']");
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.head.appendChild(link);
            }
            link.href = canvas.toDataURL();
        } catch (e) {}
    }

    let _lastNavGlowPhase = null;
    function setNavTabGlow(phaseKey) {
        if (!navTabTiempo || phaseKey === _lastNavGlowPhase) return;
        _lastNavGlowPhase = phaseKey;
        navTabTiempo.classList.remove(
            'nav-tiempo-trabajo', 'nav-tiempo-pausa', 'nav-tiempo-calle',
            'nav-tiempo-comida', 'nav-tiempo-ocio', 'nav-tiempo-espiritual', 'nav-tiempo-dormir'
        );
        if (phaseKey && phaseKey !== 'detenido') {
            navTabTiempo.classList.add(`nav-tiempo-${phaseKey}`);
        }
    }

    let _lastLiveStateKey = '';
    let _lastPomodoroAlertMsg = '';
    let _lastPomodoroFillColor = '';
    let _lastPomodoroPct = '';

    function updateLiveTimerUI() {
        if (!currentServerState || !currentServerState.active_interval) {
            if (_lastLiveStateKey !== 'detenido') {
                _lastLiveStateKey = 'detenido';
                if (timerDisplay) timerDisplay.textContent = '00:00:00';
                if (timerSublabel) timerSublabel.textContent = 'Jornada detenida o en espera';
                if (activeBadge) {
                    activeBadge.textContent = 'Detenido';
                    activeBadge.className = 'phase-badge phase-detenido';
                }
                if (heroCard) heroCard.className = 'section-card tiempo-hero-card';
                if (phaseDot) phaseDot.style.background = 'transparent';
                if (pomodoroFill) pomodoroFill.style.width = '0%';
                if (pomodoroAlert) pomodoroAlert.style.display = 'none';
                _lastPomodoroAlertMsg = '';
                _lastPomodoroPct = '0%';
                setNavTabGlow('detenido');
                updateDynamicFavicon('#6b7280');
                document.title = 'Vromlix • Dashboard';
                highlightActiveButton('detenido');
            }
            return;
        }

        const active = currentServerState.active_interval;
        const nowEpoch = Date.now() / 1000.0;
        const elapsed = Math.max(0, nowEpoch - active.start_epoch);
        const timeFormatted = formatSecs(elapsed);

        if (timerDisplay && timerDisplay.textContent !== timeFormatted) {
            timerDisplay.textContent = timeFormatted;
        }

        const phaseKey = (active.phase || '').toLowerCase();
        const cfg = PHASE_CONFIG[phaseKey] || PHASE_CONFIG['foco'];
        const stateKey = `${phaseKey}|${active.subtag || ''}|${active.start_iso || ''}`;

        if (stateKey !== _lastLiveStateKey) {
            _lastLiveStateKey = stateKey;
            const ignoredSubtags = ['deep_work', 'deepwork', '5min', 'general', 'noche'];
            const displayTitle = (active.subtag && !ignoredSubtags.includes(active.subtag.toLowerCase())) 
                ? `${cfg.title} (${active.subtag})` 
                : cfg.title;
            if (activeBadge) {
                activeBadge.textContent = displayTitle;
                activeBadge.className = `phase-badge ${cfg.class}`;
            }
            if (timerSublabel) {
                timerSublabel.textContent = `${cfg.sub} • Desde ${active.start_iso ? active.start_iso.substring(11, 16) : ''}`;
            }
            if (phaseDot) phaseDot.style.background = cfg.color;
            setNavTabGlow(phaseKey);
            updateDynamicFavicon(cfg.color);
            highlightActiveButton(phaseKey);
            if (heroCard) {
                heroCard.className = `section-card tiempo-hero-card card-glow-${phaseKey}`;
            }
        }

        const nextTitle = `${timeFormatted} | ${cfg.title} • Vromlix`;
        if (document.title !== nextTitle) {
            document.title = nextTitle;
        }

        // Pomodoro Progress Bar (0 to 45 mins target)
        if (pomodoroFill) {
            let nextPct = '0%';
            let nextFillColor = '';
            let nextAlertHtml = '';
            if (phaseKey === 'trabajo' || phaseKey === 'foco') {
                const targetSec = 45 * 60; // 45m deep work
                const pct = Math.min(100, Math.round((elapsed / targetSec) * 100));
                nextPct = `${pct}%`;
                if (elapsed >= 45 * 60) {
                    nextFillColor = 'var(--accent-warning)';
                    nextAlertHtml = `<b>Límite de 45m (${formatShortSecs(elapsed)}):</b> Momento ideal para tomar tu pausa corta de 5 min.`;
                } else if (elapsed >= 25 * 60) {
                    nextFillColor = 'var(--accent-primary)';
                    nextAlertHtml = `<b>25m cumplidos (${formatShortSecs(elapsed)}):</b> Al cerrar tu idea actual, puedes tomar 5 min de descanso.`;
                } else {
                    nextFillColor = 'var(--accent-success)';
                }
            } else if (phaseKey === 'pausa') {
                const pauseTarget = 5 * 60; // 5 min
                const pct = Math.min(100, Math.round((elapsed / pauseTarget) * 100));
                nextPct = `${pct}%`;
                nextFillColor = 'var(--accent-warning)';
                if (elapsed >= 5 * 60) {
                    nextAlertHtml = `<b>Pausa completada (5 min):</b> Listo para volver al foco.`;
                }
            }

            if (nextPct !== _lastPomodoroPct) {
                _lastPomodoroPct = nextPct;
                pomodoroFill.style.width = nextPct;
            }
            if (nextFillColor && nextFillColor !== _lastPomodoroFillColor) {
                _lastPomodoroFillColor = nextFillColor;
                pomodoroFill.style.background = nextFillColor;
            }
            if (pomodoroAlert && nextAlertHtml !== _lastPomodoroAlertMsg) {
                _lastPomodoroAlertMsg = nextAlertHtml;
                if (nextAlertHtml) {
                    pomodoroAlert.style.display = 'block';
                    pomodoroAlert.innerHTML = nextAlertHtml;
                } else {
                    pomodoroAlert.style.display = 'none';
                }
            }
        }
    }

    let _lastHighlightPhase = null;
    function highlightActiveButton(phase) {
        if (phase === _lastHighlightPhase) return;
        _lastHighlightPhase = phase;
        document.querySelectorAll('.btn-tiempo-hero, .btn-tiempo-subaction, .btn-sleep-action').forEach(btn => btn.classList.remove('active-phase'));
        let targetId = `btn-phase-${phase}`;
        if (phase === 'foco' || phase === 'trabajo') targetId = 'btn-phase-trabajo';
        if (phase === 'parar' || phase === 'detener') targetId = 'btn-phase-detener';
        if (['cocinar', 'comida', 'bano', 'descanso', 'espiritual', 'lavar', 'casa'].includes(phase)) targetId = 'btn-group-rutinas';
        const targetBtn = document.getElementById(targetId);
        if (targetBtn) targetBtn.classList.add('active-phase');

        // Sincronizar estado visual del interruptor unificado Dormir / Despertar
        const sleepToggleBtn = document.getElementById('btn-toggle-sleep');
        if (sleepToggleBtn) {
            if (phase === 'dormir') {
                sleepToggleBtn.classList.add('sleeping');
                sleepToggleBtn.innerHTML = '<span class="sleep-toggle-icon">☀️</span><span class="sleep-toggle-label">Despertar</span>';
                sleepToggleBtn.title = 'Marcar despertar y registrar descanso nocturno';
            } else {
                sleepToggleBtn.classList.remove('sleeping');
                sleepToggleBtn.innerHTML = '<span class="sleep-toggle-icon">🌙</span><span class="sleep-toggle-label">Dormir</span>';
                sleepToggleBtn.title = 'Marcar inicio de descanso nocturno';
            }
        }
    }

    function renderStats(state) {
        if (!state) return;
        currentServerState = state;

        if (statNetWork) statNetWork.textContent = state.net_work_formatted || '0m';
        if (bulletWorkMeasure) {
            const workSec = state.net_work_seconds || 0;
            const scaleMaxSec = 8 * 3600; // Escala máxima de 8 horas de foco
            const pct = Math.min(100, Math.max(0, Math.round((workSec / scaleMaxSec) * 100)));
            bulletWorkMeasure.style.width = `${pct}%`;
            bulletWorkMeasure.title = `Foco acumulado: ${Math.round(workSec / 3600 * 10) / 10}h / Meta: 6h (${pct}% de la escala)`;
        }
        if (statWorkEff) {
            const foRatio = state.focus_ocio_ratio ? `${state.focus_ocio_ratio}x` : '--';
            statWorkEff.textContent = `Eficiencia: ${state.efficiency_pct || 0}% • Ratio F/O: ${foRatio}`;
        }

        if (statTotalPauses) statTotalPauses.textContent = state.total_pause_formatted || '0m';
        if (statPauseCount) {
            statPauseCount.textContent = `${state.pause_count || 0} pausas • Promedio: ${state.pause_avg_formatted || '0m'}`;
        }

        if (statTotalStreet) statTotalStreet.textContent = state.street_formatted || '0m';
        if (statStreetCount) statStreetCount.textContent = `${(state.street_breakdown || []).length} salidas registradas`;

        if (statLastSleep) {
            if (state.last_sleep && state.last_sleep.duration_hours) {
                statLastSleep.textContent = `${state.last_sleep.duration_hours}h`;
            } else {
                statLastSleep.textContent = '--h';
            }
        }

        const statRutinas = document.getElementById('stat-rutinas-total');
        if (statRutinas) {
            statRutinas.textContent = `Rutinas hoy: ${state.rutinas_formatted || '0m'}`;
        }

        // Render Pauses Breakdown List
        if (pausesList) {
            const list = state.pauses_breakdown || [];
            if (list.length === 0) {
                pausesList.innerHTML = '<div class="empty-text">No has tomado pausas cortas aún hoy.</div>';
            } else {
                pausesList.innerHTML = list.map((p, idx) => `
                    <div class="tiempo-breakdown-item">
                        <span class="breakdown-idx">Pausa #${idx + 1}</span>
                        <span class="breakdown-range">${p.start} ➔ ${p.end}</span>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span class="breakdown-dur badge-amber">${p.duration_formatted}</span>
                            <button class="tiempo-delete-btn" onclick="window.eliminarIntervalo(${p.id})" title="Eliminar registro de prueba">🗑️</button>
                        </div>
                    </div>
                `).join('');
            }
        }

        // Render Street Breakdown List
        if (streetList) {
            const list = state.street_breakdown || [];
            if (list.length === 0) {
                streetList.innerHTML = '<div class="empty-text">Sin salidas registradas hoy.</div>';
            } else {
                streetList.innerHTML = list.map(s => `
                    <div class="tiempo-breakdown-item">
                        <span class="breakdown-idx">🚶‍♂️ ${escapeHTML(s.subtag)}</span>
                        <span class="breakdown-range">${s.time}</span>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span class="breakdown-dur badge-orange">${s.duration_formatted}</span>
                            <button class="tiempo-delete-btn" onclick="window.eliminarIntervalo(${s.id})" title="Eliminar registro de prueba">🗑️</button>
                        </div>
                    </div>
                `).join('');
            }
        }

        // Render ALL Sessions of Today (with dynamic category filter & prominent delete buttons)
        window.lastKnownTimeIntervals = state.today_intervals || [];
        renderFilteredIntervals();
    }

    let currentIntervalFilter = 'todos';
    window.filtrarIntervalos = function(filter) {
        currentIntervalFilter = filter;
        document.querySelectorAll('.filter-pill').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('onclick').includes(`'${filter}'`));
        });
        renderFilteredIntervals();
    };

    function renderFilteredIntervals() {
        const allIntervalsList = document.getElementById('today-all-intervals-list');
        if (!allIntervalsList) return;

        const list = window.lastKnownTimeIntervals || [];
        let filtered = list;
        if (currentIntervalFilter === 'trabajo') {
            filtered = list.filter(item => (item.phase || '').toLowerCase() === 'trabajo');
        } else if (currentIntervalFilter === 'pausa') {
            filtered = list.filter(item => (item.phase || '').toLowerCase() === 'pausa');
        } else if (currentIntervalFilter === 'calle') {
            filtered = list.filter(item => (item.phase || '').toLowerCase() === 'calle');
        } else if (currentIntervalFilter === 'otros') {
            filtered = list.filter(item => {
                const p = (item.phase || '').toLowerCase();
                return p === 'comida' || p === 'cocinar' || p === 'bano' || p === 'descanso' || p === 'ocio' || p === 'espiritual' || p === 'lavar' || p === 'casa';
            });
        }

        if (filtered.length === 0) {
            allIntervalsList.innerHTML = '<div class="empty-text">Sin registros bajo este filtro hoy.</div>';
            return;
        }

        allIntervalsList.innerHTML = filtered.map(item => {
            const phase = (item.phase || '').toLowerCase();
            const cfg = PHASE_CONFIG[phase] || { title: phase.toUpperCase(), color: '#9ca3af' };
            const startStr = item.start_iso ? item.start_iso.substring(11, 16) : '';
            const endStr = item.end_iso ? item.end_iso.substring(11, 16) : (item.is_active ? 'En curso ⏳' : '');
            const dur = formatShortSecs(item.duration_seconds || 0);
            const safeItem = JSON.stringify(item).replace(/"/g, '&quot;');
            return `
                <div class="tiempo-breakdown-item" style="border-left: 3px solid ${cfg.color};">
                    <div>
                        <span class="breakdown-idx" style="color: ${cfg.color}; font-weight: 700;">${cfg.title}</span>
                        ${item.subtag ? `<span style="color: #cbd5e1; font-size: 0.88rem; margin-left: 6px;">• ${escapeHTML(item.subtag)}</span>` : ''}
                        <span class="breakdown-range" style="margin-left: 10px; color: #94a3b8; font-size: 0.84rem;">(${startStr} ➔ ${endStr})</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px;">
                        <span class="breakdown-dur" style="background: rgba(255,255,255,0.06); color: ${cfg.color}; font-weight:700;">${dur}</span>
                        <button class="tiempo-action-btn tiempo-split-btn" onclick="window.abrirModalDividirIntervalo(${safeItem})" title="Dividir este intervalo en dos actividades">Dividir</button>
                        <button class="tiempo-action-btn tiempo-edit-btn" onclick="window.abrirModalEditarIntervalo(${safeItem})" title="Editar hora o fase">Editar</button>
                        <button class="tiempo-delete-btn" onclick="window.eliminarIntervalo(${item.id})" title="Eliminar este registro">Borrar</button>
                    </div>
                </div>
            `;
        }).reverse().join('');
    }

    // ==========================================
    // OFFLINE QUEUE & LOCAL-FIRST RESILIENCE
    // ==========================================
    function getOfflineQueue() {
        try {
            return JSON.parse(localStorage.getItem('vromlix_offline_queue') || '[]');
        } catch(e) {
            return [];
        }
    }

    function saveOfflineQueue(q) {
        try {
            localStorage.setItem('vromlix_offline_queue', JSON.stringify(q));
        } catch(e) {}
    }

    function enqueueOfflineAction(actionObj) {
        const q = getOfflineQueue();
        q.push(actionObj);
        saveOfflineQueue(q);
        updateSyncBadge(false, q.length);
    }

    function flushOfflineQueue() {
        const q = getOfflineQueue();
        if (!q || q.length === 0) return;

        fetch('/api/time/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ events: q })
        })
        .then(res => res.json())
        .then(data => {
            if (data && data.success) {
                localStorage.removeItem('vromlix_offline_queue');
                if (data.state) {
                    renderStats(data.state);
                    updateLiveTimerUI();
                    loadHistory();
                }
                updateSyncBadge(true, 0);
                showToast(`🟢 ${data.synced_count || q.length} acciones sincronizadas con tu laptop.`);
            }
        })
        .catch(err => {
            updateSyncBadge(false, q.length);
        });
    }

    window.addEventListener('online', flushOfflineQueue);

    // ==========================================
    // MODALES DE DIVIDIR, EDITAR Y VER DÍAS
    // ==========================================
    window.cerrarModalTiempo = function() {
        const modal = document.getElementById('tiempo-active-modal');
        if (modal) modal.remove();
    };

    window.abrirModalDividirIntervalo = function(item) {
        window.cerrarModalTiempo();
        const startStr = item.start_iso ? item.start_iso.substring(11, 16) : '00:00';
        const endStr = item.end_iso ? item.end_iso.substring(11, 16) : '23:59';
        const dateStr = item.session_date || (item.start_iso ? item.start_iso.substring(0, 10) : '');

        const modal = document.createElement('div');
        modal.id = 'tiempo-active-modal';
        modal.className = 'tiempo-modal-overlay';
        modal.innerHTML = `
            <div class="tiempo-modal-card">
                <div class="tiempo-modal-title">
                    <span>✂️ Dividir Intervalo</span>
                    <button class="tiempo-modal-close-btn" onclick="window.cerrarModalTiempo()">✕</button>
                </div>
                <div style="font-size:0.85rem; color:#94a3b8; margin-bottom:14px; background:rgba(255,255,255,0.04); padding:10px; border-radius:8px;">
                    <div><b>Fase actual:</b> <span style="color:#38bdf8;">${item.phase.toUpperCase()}</span> (${item.subtag || 'General'})</div>
                    <div><b>Rango:</b> ${startStr} ➔ ${endStr} (${formatShortSecs(item.duration_seconds || 0)})</div>
                </div>
                <div class="tiempo-modal-field">
                    <label>Hora de División (entre ${startStr} y ${endStr}):</label>
                    <input type="time" id="split-time-input" value="${startStr}" required>
                </div>
                <div class="tiempo-modal-field">
                    <label>Nueva Fase (para la 2ª mitad):</label>
                    <select id="split-new-phase">
                        <option value="calle" ${item.phase === 'calle' ? 'selected' : ''}>Calle (Transporte, Espera, Citas)</option>
                        <option value="trabajo">Trabajo / Foco</option>
                        <option value="pausa">Pausa</option>
                        <option value="comida">Comida (Comer)</option>
                        <option value="cocinar">Cocinar</option>
                        <option value="lavar">Lavar</option>
                        <option value="casa">Casa</option>
                        <option value="bano">Baño</option>
                        <option value="ocio">Ocio (YouTube, Película, TikTok)</option>
                        <option value="espiritual">Espiritual (Mormón)</option>
                        <option value="descanso">Descanso / Siesta</option>
                    </select>
                </div>
                <div class="tiempo-modal-field">
                    <label>Subetiqueta (ej. Transporte, Espera / Zócalo, Psicólogo):</label>
                    <input type="text" id="split-new-subtag" placeholder="ej. Transporte, Psicólogo, Zócalo" value="">
                </div>
                <div class="tiempo-modal-field">
                    <label>Nota opcional:</label>
                    <input type="text" id="split-new-note" placeholder="Detalle de la actividad" value="">
                </div>
                <div class="tiempo-modal-actions">
                    <button class="tiempo-modal-btn-cancel" onclick="window.cerrarModalTiempo()">Cancelar</button>
                    <button class="tiempo-modal-btn-primary" onclick="window.ejecutarDivisionIntervalo(${item.id}, '${dateStr}')">✂️ Dividir Ahora</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    };

    window.ejecutarDivisionIntervalo = function(id, dateStr) {
        const splitTime = document.getElementById('split-time-input').value;
        const newPhase = document.getElementById('split-new-phase').value;
        const newSubtag = document.getElementById('split-new-subtag').value.trim();
        const newNote = document.getElementById('split-new-note').value.trim();

        if (!splitTime) {
            alert("Por favor indica la hora de división.");
            return;
        }

        const splitIso = `${dateStr}T${splitTime}:00-06:00`;
        const payload = { id, split_iso: splitIso, new_phase: newPhase, new_subtag: newSubtag, new_note: newNote };

        fetch('/api/time/split', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.state) {
                renderStats(data.state);
                updateLiveTimerUI();
                loadHistory();
                window.cerrarModalTiempo();
                showToast("✂️ Intervalo dividido exitosamente.");
            } else if (data.error) {
                alert(data.error);
            }
        })
        .catch(err => {
            enqueueOfflineAction({ action: 'split', ...payload });
            window.cerrarModalTiempo();
            showToast("✂️ División guardada localmente (se sincronizará al conectar).");
        });
    };

    window.abrirModalEditarIntervalo = function(item) {
        window.cerrarModalTiempo();
        const startStr = item.start_iso ? item.start_iso.substring(11, 16) : '00:00';
        const endStr = item.end_iso ? item.end_iso.substring(11, 16) : '';
        const dateStr = item.session_date || (item.start_iso ? item.start_iso.substring(0, 10) : '');

        const modal = document.createElement('div');
        modal.id = 'tiempo-active-modal';
        modal.className = 'tiempo-modal-overlay';
        modal.innerHTML = `
            <div class="tiempo-modal-card">
                <div class="tiempo-modal-title">
                    <span>✏️ Editar Intervalo #${item.id}</span>
                    <button class="tiempo-modal-close-btn" onclick="window.cerrarModalTiempo()">✕</button>
                </div>
                <div class="tiempo-modal-field">
                    <label>Fase:</label>
                    <select id="edit-phase">
                        <option value="calle" ${item.phase === 'calle' ? 'selected' : ''}>Calle</option>
                        <option value="trabajo" ${(item.phase === 'trabajo' || item.phase === 'foco') ? 'selected' : ''}>Trabajo / Foco</option>
                        <option value="pausa" ${item.phase === 'pausa' ? 'selected' : ''}>Pausa</option>
                        <option value="comida" ${item.phase === 'comida' ? 'selected' : ''}>Comida</option>
                        <option value="cocinar" ${item.phase === 'cocinar' ? 'selected' : ''}>Cocinar</option>
                        <option value="lavar" ${item.phase === 'lavar' ? 'selected' : ''}>Lavar</option>
                        <option value="casa" ${item.phase === 'casa' ? 'selected' : ''}>Casa</option>
                        <option value="bano" ${item.phase === 'bano' ? 'selected' : ''}>Baño</option>
                        <option value="ocio" ${item.phase === 'ocio' ? 'selected' : ''}>Ocio</option>
                        <option value="espiritual" ${item.phase === 'espiritual' ? 'selected' : ''}>Espiritual</option>
                        <option value="dormir" ${item.phase === 'dormir' ? 'selected' : ''}>Dormir</option>
                        <option value="descanso" ${item.phase === 'descanso' ? 'selected' : ''}>Descanso / Siesta</option>
                    </select>
                </div>
                <div class="tiempo-modal-field">
                    <label>Subetiqueta:</label>
                    <input type="text" id="edit-subtag" value="${escapeHTML(item.subtag || '')}">
                </div>
                <div style="display:flex; gap:10px;">
                    <div class="tiempo-modal-field" style="flex:1;">
                        <label>Hora Inicio:</label>
                        <input type="time" id="edit-start-time" value="${startStr}">
                    </div>
                    <div class="tiempo-modal-field" style="flex:1;">
                        <label>Hora Fin:</label>
                        <input type="time" id="edit-end-time" value="${endStr}">
                    </div>
                </div>
                <div class="tiempo-modal-field">
                    <label>Nota:</label>
                    <input type="text" id="edit-note" value="${escapeHTML(item.note || '')}">
                </div>
                <div class="tiempo-modal-actions">
                    <button class="tiempo-modal-btn-cancel" onclick="window.cerrarModalTiempo()">Cancelar</button>
                    <button class="tiempo-modal-btn-primary" onclick="window.ejecutarEdicionIntervalo(${item.id}, '${dateStr}')">💾 Guardar Cambios</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    };

    window.ejecutarEdicionIntervalo = function(id, dateStr) {
        const phase = document.getElementById('edit-phase').value;
        const subtag = document.getElementById('edit-subtag').value.trim();
        const startTime = document.getElementById('edit-start-time').value;
        const endTime = document.getElementById('edit-end-time').value;
        const note = document.getElementById('edit-note').value.trim();

        const startIso = startTime ? `${dateStr}T${startTime}:00-06:00` : undefined;
        const endIso = endTime ? `${dateStr}T${endTime}:00-06:00` : undefined;

        const payload = { id, phase, subtag, start_iso: startIso, end_iso: endIso, note };

        fetch('/api/time/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (data.state) {
                renderStats(data.state);
                updateLiveTimerUI();
                loadHistory();
                window.cerrarModalTiempo();
                showToast("✏️ Intervalo actualizado correctamente.");
            } else if (data.error) {
                alert(data.error);
            }
        })
        .catch(err => {
            enqueueOfflineAction({ action: 'update', ...payload });
            window.cerrarModalTiempo();
            showToast("✏️ Modificación guardada localmente (se sincronizará al conectar).");
        });
    };

    window.verIntervalosDia = function(dateStr) {
        window.cerrarModalTiempo();
        fetch(`/api/time/day?date=${dateStr}`)
            .then(res => res.json())
            .then(data => {
                const list = data.intervals || [];
                const modal = document.createElement('div');
                modal.id = 'tiempo-active-modal';
                modal.className = 'tiempo-modal-overlay';
                modal.innerHTML = `
                    <div class="tiempo-modal-card" style="max-width: 600px; max-height: 85vh; display: flex; flex-direction: column;">
                        <div class="tiempo-modal-title">
                            <span>📅 Intervalos del ${dateStr}</span>
                            <button class="tiempo-modal-close-btn" onclick="window.cerrarModalTiempo()">✕</button>
                        </div>
                        <div style="overflow-y: auto; flex: 1; padding-right: 4px; display: flex; flex-direction: column; gap: 8px;">
                            ${list.length === 0 ? '<div style="color:#94a3b8; text-align:center; padding:20px;">Sin intervalos registrados en este día.</div>' : list.map(item => {
                                const p = (item.phase || '').toLowerCase();
                                const cfg = PHASE_CONFIG[p] || { title: p.toUpperCase(), color: '#9ca3af' };
                                const s = item.start_iso ? item.start_iso.substring(11, 16) : '';
                                const e = item.end_iso ? item.end_iso.substring(11, 16) : (item.is_active ? 'En curso' : '');
                                const safeItem = JSON.stringify(item).replace(/"/g, '&quot;');
                                return `
                                    <div style="background: rgba(255,255,255,0.03); border-left: 3px solid ${cfg.color}; border-radius: 6px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center;">
                                        <div>
                                            <span style="color:${cfg.color}; font-weight:700;">${cfg.title}</span>
                                            ${item.subtag ? `<span style="color:#e2e8f0; font-size:0.85rem; margin-left:6px;">• ${escapeHTML(item.subtag)}</span>` : ''}
                                            <div style="color:#94a3b8; font-size:0.8rem; margin-top:2px;">${s} ➔ ${e} (${formatShortSecs(item.duration_seconds || 0)}) ${item.note ? `[${escapeHTML(item.note)}]` : ''}</div>
                                        </div>
                                        <div style="display:flex; gap:6px;">
                                            <button class="tiempo-action-btn tiempo-split-btn" onclick="window.abrirModalDividirIntervalo(${safeItem})" title="Dividir">Dividir</button>
                                            <button class="tiempo-action-btn tiempo-edit-btn" onclick="window.abrirModalEditarIntervalo(${safeItem})" title="Editar">Editar</button>
                                            <button class="tiempo-delete-btn" onclick="window.eliminarIntervalo(${item.id}); window.cerrarModalTiempo();" title="Borrar">Borrar</button>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        <div class="tiempo-modal-actions" style="margin-top: 14px;">
                            <button class="tiempo-modal-btn-cancel" onclick="window.cerrarModalTiempo()">Cerrar</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(modal);
            })
            .catch(() => {
                showToast("Error cargando intervalos del día.");
            });
    };

    window.eliminarIntervalo = function(id) {
        if (!id) return;
        if (!confirm("¿Eliminar este registro de tiempo?")) return;
        fetch('/api/time/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: id })
        })
        .then(res => res.json())
        .then(data => {
            if (data.state) {
                renderStats(data.state);
                updateLiveTimerUI();
                loadHistory();
                showToast("🗑️ Registro eliminado.");
            }
        })
        .catch(err => {
            enqueueOfflineAction({ action: 'delete', id });
            showToast("🗑️ Eliminación guardada localmente.");
        });
    };

    let _lastServerStateSig = '';
    function loadServerState(forceRender = false) {
        fetch('/api/time/state')
            .then(res => res.text())
            .then(rawText => {
                if (!forceRender && rawText === _lastServerStateSig) {
                    return;
                }
                const data = JSON.parse(rawText);
                if (data && !data.error) {
                    _lastServerStateSig = rawText;
                    renderStats(data);
                    updateLiveTimerUI();
                    localStorage.setItem('vromlix_time_cached_state', rawText);
                    updateSyncBadge(true);
                }
            })
            .catch(err => {
                console.log("No se pudo conectar a /api/time/state, usando caché offline:", err);
                updateSyncBadge(false);
                if (!_lastServerStateSig) {
                    try {
                        const cached = JSON.parse(localStorage.getItem('vromlix_time_cached_state') || 'null');
                        if (cached) renderStats(cached);
                    } catch(e) {}
                }
            });
    }

    function renderTufteSparkline(pathId, dotId, values, width = 68, height = 16) {
        const pathEl = document.getElementById(pathId);
        const dotEl = document.getElementById(dotId);
        if (!pathEl || !values || values.length === 0) return;

        let cleanVals = values.map(v => (typeof v === 'number' && !isNaN(v)) ? v : 0);
        if (cleanVals.length === 1) cleanVals = [cleanVals[0], cleanVals[0]];

        const paddingY = 3;
        const effH = height - (paddingY * 2);
        const minVal = Math.min(...cleanVals);
        const maxVal = Math.max(...cleanVals);
        const range = (maxVal - minVal) === 0 ? 1 : (maxVal - minVal);

        const stepX = width / (cleanVals.length - 1);
        const points = cleanVals.map((val, idx) => {
            const x = Math.round(idx * stepX);
            const norm = (val - minVal) / range;
            const y = Math.round((height - paddingY) - (norm * effH));
            return { x, y };
        });

        const d = points.reduce((acc, pt, idx) => {
            return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
        }, '');

        pathEl.setAttribute('d', d);

        if (dotEl && points.length > 0) {
            const lastPt = points[points.length - 1];
            dotEl.setAttribute('cx', String(lastPt.x));
            dotEl.setAttribute('cy', String(lastPt.y));
        }
    }

    function loadHistory() {
        if (!historyBody) return;
        fetch('/api/time/history')
            .then(res => res.json())
            .then(data => {
                const list = data.history || [];
                if (list.length === 0) {
                    historyBody.innerHTML = '<tr><td colspan="10" style="text-align:center; color: var(--text-muted); padding: 14px;">Sin registros anteriores aún.</td></tr>';
                    return;
                }

                // Tufte Sparklines para tendencias de los últimos 7 días
                const recent7 = list.slice(0, 7).reverse();
                const pausasData = recent7.map(d => d.pausa ? (d.pausa / 60) : 0);
                const streetData = recent7.map(d => d.calle ? (d.calle / 60) : 0);
                const sleepData = recent7.map(d => (d.sleep_hours !== null && d.sleep_hours !== undefined) ? Number(d.sleep_hours) : 0);

                renderTufteSparkline('sparkline-pausas-path', 'sparkline-pausas-dot', pausasData);
                renderTufteSparkline('sparkline-street-path', 'sparkline-street-dot', streetData);
                renderTufteSparkline('sparkline-sleep-path', 'sparkline-sleep-dot', sleepData);

                historyBody.innerHTML = list.map(item => {
                    const slpBadge = item.sleep_hours ? (item.sleep_hours >= 7 ? 'badge-emerald' : (item.sleep_hours >= 6 ? 'badge-amber' : 'badge-rose')) : '';
                    let diagColor = '#38bdf8';
                    let diagBg = 'rgba(56, 189, 248, 0.12)';
                    if (item.diagnostico === 'Óptimo') { diagColor = '#10b981'; diagBg = 'rgba(16, 185, 129, 0.15)'; }
                    else if (item.diagnostico === 'Fuga') { diagColor = '#f43f5e'; diagBg = 'rgba(244, 63, 94, 0.15)'; }
                    else if (item.diagnostico === 'Desvelo') { diagColor = '#f59e0b'; diagBg = 'rgba(245, 158, 11, 0.15)'; }
                    else if (item.diagnostico === 'Equilibrado') { diagColor = '#818cf8'; diagBg = 'rgba(129, 140, 248, 0.15)'; }

                    const effColor = (item.efficiency_pct >= 80) ? '#10b981' : ((item.efficiency_pct >= 65) ? '#f59e0b' : '#94a3b8');
                    const foColor = (item.ratio_fo >= 3) ? '#10b981' : ((item.ratio_fo < 1 && item.ocio > 1800) ? '#f43f5e' : '#cbd5e1');

                    return `
                        <tr>
                            <td style="cursor:pointer;" onclick="window.verIntervalosDia('${item.date}')" title="Ver y editar actividades detalladas de este día"><b style="color:var(--accent-primary, #38bdf8); text-decoration: underline dotted;">${item.date}</b></td>
                            <td>${item.sleep_hours ? `<span class="badge ${slpBadge}" style="font-weight:700;">${item.sleep_hours}h</span>` : '--'}</td>
                            <td><span style="color:#10b981; font-weight:700;">${item.trabajo_formatted || formatShortSecs(item.trabajo)}</span></td>
                            <td><span style="color:${effColor}; font-weight:600;">${item.efficiency_pct || 0}%</span></td>
                            <td>${item.pausa_formatted || formatShortSecs(item.pausa)} <span style="font-size:0.75rem; color:#94a3b8;">(${item.pausa_count || 0})</span></td>
                            <td>${item.ocio_formatted || formatShortSecs(item.ocio)}</td>
                            <td><span style="color:${foColor}; font-weight:700;">${item.ratio_fo || 0}x</span></td>
                            <td>${item.calle_formatted || formatShortSecs(item.calle)} <span style="font-size:0.75rem; color:#94a3b8;">(${item.calle_count || 0})</span></td>
                            <td>${item.rutinas_formatted || formatShortSecs(item.rutinas)}</td>
                            <td><span style="color:${diagColor}; background:${diagBg}; padding:2px 8px; border-radius:4px; font-weight:700; font-size:0.8rem;">${item.diagnostico || 'Parcial'}</span></td>
                        </tr>
                    `;
                }).join('');
            })
            .catch(() => {});
    }

    function updateSyncBadge(isOnline, pendingCount = null) {
        const syncBadge = document.getElementById('sync-status-indicator');
        if (!syncBadge) return;
        const qLen = pendingCount !== null ? pendingCount : getOfflineQueue().length;
        if (isOnline && qLen === 0) {
            syncBadge.textContent = '🟢 Sync';
            syncBadge.className = 'sync-indicator sync-online';
            syncBadge.title = 'Conectado y sincronizado con tu laptop';
        } else if (qLen > 0) {
            syncBadge.textContent = `🟠 Offline (${qLen} pend)`;
            syncBadge.className = 'sync-indicator sync-offline';
            syncBadge.title = `${qLen} cambios guardados localmente; se sincronizarán al conectar`;
        } else {
            syncBadge.textContent = '⚪ Local';
            syncBadge.className = 'sync-indicator sync-offline';
            syncBadge.title = 'Modo local autónomo (sin conexión)';
        }
    }

    // Exposed Global Actions for UI Buttons
    window.cambiarFaseTiempo = function(phase, subtag = '', note = '') {
        const calleMenu = document.getElementById('calle-presets-menu');
        if (calleMenu) calleMenu.classList.add('hidden');
        const ocioMenu = document.getElementById('ocio-presets-menu');
        if (ocioMenu) ocioMenu.classList.add('hidden');
        const rutinasMenu = document.getElementById('rutinas-presets-menu');
        if (rutinasMenu) rutinasMenu.classList.add('hidden');

        const cleanPhase = (phase === 'parar' || phase === 'detener') ? 'detener' : phase;

        // Salvaguarda contra pulsación accidental (Ley de Fitts / Prevención de Errores)
        if (cleanPhase === 'detener' && currentServerState && currentServerState.active_interval) {
            const btnStop = document.getElementById('btn-phase-detener');
            if (btnStop && !window._timeStopConfirming) {
                window._timeStopConfirming = true;
                const origHtml = btnStop.innerHTML;
                btnStop.innerHTML = `
                    <span class="btn-hero-icon" style="color: #f59e0b;">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L1 21h22L12 2zm0 3.99L19.53 19H4.47L12 5.99zM11 10v4h2v-4h-2zm0 6v2h2v-2h-2z"/></svg>
                    </span>
                    <div class="btn-hero-info">
                        <span class="btn-hero-title" style="color: #f59e0b; font-size: 0.75rem;">¿CONFIRMAR?</span>
                    </div>
                `;
                btnStop.style.borderColor = '#f59e0b';
                btnStop.style.boxShadow = '0 0 12px rgba(245, 158, 11, 0.4)';

                if (typeof showToast === 'function') {
                    showToast("⚠️ Pulsa de nuevo para confirmar parada", "warning");
                }

                window._timeStopTimer = setTimeout(() => {
                    window._timeStopConfirming = false;
                    if (btnStop) {
                        btnStop.innerHTML = origHtml;
                        btnStop.style.borderColor = '';
                        btnStop.style.boxShadow = '';
                    }
                }, 3500);

                return;
            }
        }

        // Reset estado de confirmación de parada si se completó o fue otra fase
        if (window._timeStopTimer) {
            clearTimeout(window._timeStopTimer);
            window._timeStopTimer = null;
        }
        window._timeStopConfirming = false;
        const btnStopReset = document.getElementById('btn-phase-detener');
        if (btnStopReset) {
            btnStopReset.style.borderColor = '';
            btnStopReset.style.boxShadow = '';
            btnStopReset.innerHTML = `
                <span class="btn-hero-icon">
                    <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                </span>
                <div class="btn-hero-info">
                    <span class="btn-hero-title">PARAR</span>
                </div>
            `;
        }

        const clientIso = new Date().toISOString();
        const clientEpoch = Date.now() / 1000.0;

        // Optimistic UI state
        if (currentServerState) {
            if (cleanPhase === 'detener') {
                currentServerState.active_interval = null;
            } else {
                currentServerState.active_interval = {
                    phase: cleanPhase === 'foco' ? 'trabajo' : cleanPhase,
                    subtag: subtag,
                    start_epoch: clientEpoch,
                    start_iso: clientIso
                };
            }
            updateLiveTimerUI();
        }

        fetch('/api/time/lap', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phase: cleanPhase, subtag, note, client_iso: clientIso, client_epoch: clientEpoch })
        })
        .then(res => res.json())
        .then(data => {
            if (data.state) {
                renderStats(data.state);
                updateLiveTimerUI();
                updateSyncBadge(true);
                if (cleanPhase === 'foco' || cleanPhase === 'trabajo') {
                    showToast("SOY UN GENERADOR IMPARABLE DE RIQUEZA Y VALOR");
                } else if (cleanPhase === 'detener') {
                    showToast("Reloj parado");
                } else {
                    showToast(`Fase activada: ${subtag || cleanPhase.toUpperCase()}`);
                }
            }
        })
        .catch(err => {
            enqueueOfflineAction({
                action: 'lap',
                phase: cleanPhase,
                subtag,
                note,
                client_iso: clientIso,
                client_epoch: clientEpoch
            });
            if (cleanPhase === 'foco' || cleanPhase === 'trabajo') {
                showToast("SOY UN GENERADOR IMPARABLE DE RIQUEZA Y VALOR (Local)");
            } else {
                showToast(`⚡ Guardado local: ${subtag || cleanPhase.toUpperCase()} (se sincronizará al conectar)`);
            }
            updateSyncBadge(false);
        });
    };

    window.marcarDormir = function() {
        if (!confirm("¿Marcar inicio de descanso nocturno?")) return;
        window.cambiarFaseTiempo('dormir', 'Noche', 'A dormir');
        showToast("Que descanses bien. Sueño registrado.");
    };

    window.marcarDespertar = function() {
        fetch('/api/time/wake', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: 'Despertar' })
        })
        .then(res => res.json())
        .then(data => {
            if (data.state) {
                renderStats(data.state);
                updateLiveTimerUI();
                loadHistory();
                showToast("Buenos días. Sueño registrado y guardado.");
            }
        })
        .catch(() => {
            window.cambiarFaseTiempo('detener', '', 'Despertar');
            showToast("Buenos días. Reloj detenido.");
        });
    };

    window.toggleDormirDespertar = function() {
        const active = currentServerState && currentServerState.active_interval;
        const isSleeping = active && active.phase === 'dormir';
        if (isSleeping) {
            window.marcarDespertar();
        } else {
            window.marcarDormir();
        }
    };

    window.toggleRutinasMenu = function(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const calleMenu = document.getElementById('calle-presets-menu');
        if (calleMenu) calleMenu.classList.add('hidden');
        const ocioMenu = document.getElementById('ocio-presets-menu');
        if (ocioMenu) ocioMenu.classList.add('hidden');
        const menu = document.getElementById('rutinas-presets-menu');
        if (menu) menu.classList.toggle('hidden');
    };

    window.toggleOcioMenu = function(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const rutinasMenu = document.getElementById('rutinas-presets-menu');
        if (rutinasMenu) rutinasMenu.classList.add('hidden');
        const calleMenu = document.getElementById('calle-presets-menu');
        if (calleMenu) calleMenu.classList.add('hidden');
        const menu = document.getElementById('ocio-presets-menu');
        if (menu) menu.classList.toggle('hidden');
    };

    window.toggleCalleMenu = function(e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const rutinasMenu = document.getElementById('rutinas-presets-menu');
        if (rutinasMenu) rutinasMenu.classList.add('hidden');
        const ocioMenu = document.getElementById('ocio-presets-menu');
        if (ocioMenu) ocioMenu.classList.add('hidden');
        const menu = document.getElementById('calle-presets-menu');
        if (menu) menu.classList.toggle('hidden');
    };

    // Cerrar menús al dar clic fuera
    document.addEventListener('click', (e) => {
        const rutinasMenu = document.getElementById('rutinas-presets-menu');
        const rutinasBtn = document.getElementById('btn-group-rutinas');
        if (rutinasMenu && !rutinasMenu.classList.contains('hidden')) {
            if (!rutinasMenu.contains(e.target) && (!rutinasBtn || !rutinasBtn.contains(e.target))) {
                rutinasMenu.classList.add('hidden');
            }
        }
        const ocioMenu = document.getElementById('ocio-presets-menu');
        const ocioBtn = document.getElementById('btn-phase-ocio');
        if (ocioMenu && !ocioMenu.classList.contains('hidden')) {
            if (!ocioMenu.contains(e.target) && (!ocioBtn || !ocioBtn.contains(e.target))) {
                ocioMenu.classList.add('hidden');
            }
        }
        const calleMenu = document.getElementById('calle-presets-menu');
        const calleBtn = document.getElementById('btn-phase-calle');
        if (calleMenu && !calleMenu.classList.contains('hidden')) {
            if (!calleMenu.contains(e.target) && (!calleBtn || !calleBtn.contains(e.target))) {
                calleMenu.classList.add('hidden');
            }
        }
    });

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

    document.addEventListener('DOMContentLoaded', () => {
        if (typeof window.refreshPhoneSyncStatus === 'function') {
            setTimeout(window.refreshPhoneSyncStatus, 1200);
        }
    });

    // Auto-ticking interval (1s, pausado cuando la pestaña está oculta)
    if (localTickInterval) clearInterval(localTickInterval);
    localTickInterval = setInterval(() => {
        if (!document.hidden) updateLiveTimerUI();
    }, 1000);

    // Initial load
    loadServerState(true);
    loadHistory();

    // Polling periódico continuo (cada 3s solo cuando la pestaña está visible)
    setInterval(() => {
        if (!document.hidden) loadServerState();
    }, 3000);

    // Re-check on visibilitychange and focus
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            updateLiveTimerUI();
            loadServerState();
            loadHistory();
        }
    });
}

