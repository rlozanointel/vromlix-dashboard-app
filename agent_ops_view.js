// =========================================================================
// VROMLIX AGENT OPS & APPROVALS DASHBOARD ENGINE
// Interfaz interactiva de aprobaciones con árbitro adversarial y cola persistente
// =========================================================================

document.addEventListener('DOMContentLoaded', () => {
    initAgentOpsView();
});

function initAgentOpsView() {
    loadAgentActions();
    initFirefoxVpnControl();

    const triggerBtn = document.getElementById('agent-trigger-scan-btn');
    if (triggerBtn) {
        triggerBtn.addEventListener('click', triggerManualScan);
    }
}

let _lastAgentActionsSig = '';

async function loadAgentActions(forceRender = false) {
    const pendingContainer = document.getElementById('agent-pending-container');
    const historyContainer = document.getElementById('agent-history-container');
    const badgePending = document.getElementById('badge-agent-pending');
    const badgeActiveChats = document.getElementById('badge-agent-chats');
    const badgeAuto = document.getElementById('badge-agent-auto');

    if (!pendingContainer) return;

    try {
        const res = await fetch('/api/agent/actions');
        if (!res.ok) throw new Error('Error al consultar /api/agent/actions');
        const rawText = await res.text();
        if (!forceRender && rawText === _lastAgentActionsSig) return;
        _lastAgentActionsSig = rawText;
        const data = JSON.parse(rawText);

        const pending = data.pending || [];
        const history = data.history || [];
        const stats = data.stats || {};
        const health = data.system_health || {};

        if (badgePending) badgePending.textContent = stats.pending_count ?? pending.length;
        if (badgeActiveChats) badgeActiveChats.textContent = stats.active_chats ?? '-';
        if (badgeAuto) badgeAuto.textContent = stats.auto_executed ?? '-';

        renderSystemHealthBar(health);

        // Sincronizar Badge en Barra de Navegación y Banner en Vista Principal
        const navAgenteBadge = document.getElementById('nav-agente-badge');
        const attentionBanner = document.getElementById('dashboard-attention-banner');
        const pendingCount = stats.pending_count ?? pending.length;

        if (pendingCount > 0) {
            if (navAgenteBadge) {
                navAgenteBadge.textContent = pendingCount;
                navAgenteBadge.style.display = 'inline-flex';
            }
            if (attentionBanner) {
                const topItem = pending[0];
                const titleEl = document.getElementById('attention-banner-title');
                const descEl = document.getElementById('attention-banner-desc');
                if (titleEl) titleEl.textContent = topItem.title || 'Atención Requerida';
                if (descEl) descEl.textContent = `${pendingCount} elemento(s) pendiente(s) de revisión en el sistema.`;
                attentionBanner.style.display = 'flex';
            }
        } else {
            if (navAgenteBadge) navAgenteBadge.style.display = 'none';
            if (attentionBanner) attentionBanner.style.display = 'none';
        }

        // Render Pendientes
        if (pending.length === 0) {
            pendingContainer.innerHTML = `
                <div class="agent-empty-state">
                    <div class="empty-icon">🛡️</div>
                    <h3>Bandeja al Día</h3>
                    <p>No hay alertas ni propuestas pendientes de revisión.</p>
                </div>
            `;
        } else {
            pendingContainer.innerHTML = pending.map(act => renderActionCard(act, true)).join('');
        }

        // Render Historial
        if (historyContainer) {
            if (history.length === 0) {
                historyContainer.innerHTML = `<div class="agent-history-empty">Sin historial de acciones previas aún.</div>`;
            } else {
                historyContainer.innerHTML = history.map(act => renderActionCard(act, false)).join('');
            }
        }

    } catch (err) {
        console.error('Error cargando acciones de agente:', err);
        pendingContainer.innerHTML = `<div class="agent-error-state">⚠️ Error conectando con el servidor de aprobaciones: ${err.message}</div>`;
    }
}

function renderSystemHealthBar(health) {
    const bar = document.getElementById('agent-system-health-bar');
    if (!bar) return;

    const pm2List = Array.isArray(health.pm2) ? health.pm2 : [];
    const pool = health.api_pool;
    const lastLog = health.last_log;

    const pm2Pills = pm2List.map(p => {
        const isUp = p.status === 'online';
        const dotColor = isUp ? '#22c55e' : '#64748b';
        return `<span class="agent-health-pill ${isUp ? 'is-online' : 'is-stopped'}" title="Reinicios: ${p.restarts} · RAM: ${p.mem_mb} MB">
            <span class="agent-health-dot" style="background:${dotColor};"></span>
            <strong>${escapeHtml(p.name)}</strong>
            <span class="agent-health-meta">${isUp ? `${p.mem_mb} MB` : p.status}</span>
        </span>`;
    }).join('');

    const apiHtml = pool
        ? `<span class="agent-health-pill is-info" title="Última auditoría: ${escapeHtml(pool.timestamp || '')}">
            🔑 Gemini APIs: <strong>${pool.active_count}/${pool.total_keys}</strong> activas
           </span>`
        : '';

    const logHtml = lastLog
        ? `<div class="agent-health-lastlog">🕒 Último evento nocturno: <code>${escapeHtml(lastLog.action_type || '')}</code> — ${escapeHtml((lastLog.message || '').slice(0, 120))}</div>`
        : '';

    bar.innerHTML = `
        <div class="agent-health-pills-row">
            ${pm2Pills || '<span class="agent-health-pill">PM2 no consultable</span>'}
            ${apiHtml}
        </div>
        ${logHtml}
    `;
}

function renderActionCard(act, isPending) {
    const catIcons = {
        'IDENTITY': '👤 Identidad',
        'SKILL': '⚡ Skill',
        'SCRIPT_TOOL': '🛠️ Script / Herramienta',
        'ORGANIZATION': '📁 Organización',
        'ROUTINE': '⚙️ Rutina',
        'OPS_ALERT': '🚨 Alerta Operativa',
        'SYSTEM_UPDATE': '📦 Actualización Sistema',
        'MODEL_UPGRADE': '🚀 Nuevo Modelo Gemini'
    };
    const catLabel = catIcons[act.category] || act.category || 'Acción';

    const riskBadges = {
        'LOW': '<span class="agent-badge badge-routine">🟢 Bajo</span>',
        'ROUTINE_AUTO': '<span class="agent-badge badge-routine">🟢 Rutina Auto</span>',
        'MEDIUM': '<span class="agent-badge badge-medium">🟡 Riesgo Medio</span>',
        'HIGH_CANONICAL': '<span class="agent-badge badge-canonical">🔴 Canónico / Identidad</span>',
        'CRITICAL': '<span class="agent-badge badge-critical">🚨 Crítico</span>'
    };
    const riskBadge = riskBadges[act.risk_level] || `<span class="agent-badge">${act.risk_level || ''}</span>`;

    const statusBadges = {
        'PENDING': '<span class="status-badge badge-pending">⏳ Pendiente</span>',
        'PENDING_APPROVAL': '<span class="status-badge badge-pending">⏳ Informativo / Revisar</span>',
        'APPROVED': '<span class="status-badge badge-approved">✅ Aprobado (en cola)</span>',
        'COMPLETED': '<span class="status-badge badge-approved">✓ Resuelto</span>',
        'REJECTED': '<span class="status-badge badge-rejected">❌ Descartado</span>',
        'EXPLAIN_REQUESTED': '<span class="status-badge badge-explain">💡 Explicación Solicitada</span>',
        'UNDER_REVIEW': '<span class="status-badge badge-review">🔍 En Revisión</span>',
        'AUTO_EXECUTED': '<span class="status-badge badge-auto">⚡ Auto-Ejecutado</span>',
        'SUPERSEDED': '<span class="status-badge badge-superseded">🔄 Reemplazado</span>'
    };
    const statusBadge = statusBadges[act.status] || `<span class="status-badge">${act.status}</span>`;

    const dateStr = act.updated_at ? new Date(act.updated_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : '';
    const diffBlock = act.diff_or_code ? `<pre class="agent-code-block"><code>${escapeHtml(act.diff_or_code)}</code></pre>` : '';
    const feedbackBlock = act.user_feedback ? `<div class="agent-feedback-preview"><b>Tu nota:</b> ${escapeHtml(act.user_feedback)}</div>` : '';

    const isManualAlert = ['SYSTEM_UPDATE', 'MODEL_UPGRADE', 'OPS_ALERT'].includes(act.category);
    let controlsHtml = '';
    if (isPending) {
        if (isManualAlert) {
            const copyCmdBtn = act.diff_or_code
                ? `<button class="btn-agent-action btn-explain" onclick="window.copyAgentCommand('${act.id}')" title="Copiar comando al portapapeles">📋 Copiar Comando</button>`
                : '';
            const verifyAptBtn = act.category === 'SYSTEM_UPDATE'
                ? `<button class="btn-agent-action btn-review" onclick="handleActionDecision('${act.id}', 'verify_updates')" title="Comprobar si aún hay paquetes pendientes en apt">🔄 Verificar apt</button>`
                : '';
            controlsHtml = `
                <div class="agent-card-controls">
                    <div class="agent-feedback-input-wrapper">
                        <input type="text" id="feedback-${act.id}" class="agent-feedback-input" placeholder="Nota opcional (ej: actualizado manualmente)...">
                    </div>
                    <div class="agent-btn-group">
                        ${copyCmdBtn}
                        ${verifyAptBtn}
                        <button class="btn-agent-action btn-approve" onclick="handleActionDecision('${act.id}', 'complete')" title="Marcar esta alerta como ya atendida">
                            ✓ Marcar Resuelto
                        </button>
                        <button class="btn-agent-action btn-reject" onclick="handleActionDecision('${act.id}', 'reject')" title="Descartar aviso">
                            ❌ Descartar
                        </button>
                    </div>
                </div>
            `;
        } else {
            controlsHtml = `
                <div class="agent-card-controls">
                    <div class="agent-feedback-input-wrapper">
                        <input type="text" id="feedback-${act.id}" class="agent-feedback-input" placeholder="Comentario o instrucción adicional (opcional)...">
                    </div>
                    <div class="agent-btn-group">
                        <button class="btn-agent-action btn-approve" onclick="handleActionDecision('${act.id}', 'approve')" title="Guardar aprobación para la próxima corrida de agent_nightly_ops">
                            ✅ Aprobar
                        </button>
                        <button class="btn-agent-action btn-reject" onclick="handleActionDecision('${act.id}', 'reject')" title="Rechazar propuesta">
                            ❌ Rechazar
                        </button>
                        <button class="btn-agent-action btn-explain" onclick="handleActionDecision('${act.id}', 'explain')" title="Pedir más detalle">
                            💡 Explicar Mejor
                        </button>
                        <button class="btn-agent-action btn-review" onclick="handleActionDecision('${act.id}', 'review')" title="Dejar en revisión">
                            🔍 En Revisión
                        </button>
                    </div>
                </div>
            `;
        }
    }

    return `
        <div class="agent-action-card ${isPending ? 'card-pending' : 'card-history'}" id="card-${act.id}">
            <div class="agent-card-header">
                <div class="agent-card-tags">
                    <span class="agent-category-tag">${catLabel}</span>
                    ${riskBadge}
                    ${statusBadge}
                </div>
                <div class="agent-card-meta">
                    <span class="agent-date">${dateStr}</span>
                    <span class="agent-source-chat" title="Chat de Origen">${act.chat_source_id ? act.chat_source_id.slice(0, 8) : ''}</span>
                </div>
            </div>

            <h3 class="agent-card-title">${escapeHtml(act.title)}</h3>
            <div class="agent-card-desc">${escapeHtml(act.description).replace(/\n/g, '<br>')}</div>

            ${diffBlock}

            ${act.adversarial_verdict ? `
                <div class="agent-adversarial-box">
                    <div class="adversarial-header">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                        <span>Dictamen del Árbitro Adversarial (Red Team)</span>
                    </div>
                    <div class="adversarial-content">${escapeHtml(act.adversarial_verdict).replace(/\n/g, '<br>')}</div>
                </div>
            ` : ''}

            ${feedbackBlock}

            ${controlsHtml}
        </div>
    `;
}

window.copyAgentCommand = function(actionId) {
    const card = document.getElementById(`card-${actionId}`);
    const codeEl = card ? card.querySelector('.agent-code-block code') : null;
    if (!codeEl) return;
    const text = codeEl.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showAgentNotification(`Comando copiado: ${text}`, 'info');
        });
    }
};

async function handleActionDecision(actionId, decisionType) {
    const feedbackInput = document.getElementById(`feedback-${actionId}`);
    const feedback = feedbackInput ? feedbackInput.value.trim() : '';
    const cardEl = document.getElementById(`card-${actionId}`);

    if (cardEl) {
        cardEl.style.opacity = '0.5';
        cardEl.style.pointerEvents = 'none';
    }

    try {
        const res = await fetch('/api/agent/action-update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                id: actionId,
                action: decisionType,
                feedback: feedback
            })
        });

        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Error al procesar acción');

        let undoHtml = '';
        if (decisionType === 'approve' || decisionType === 'reject' || decisionType === 'complete') {
            undoHtml = ` <a href="javascript:void(0)" onclick="handleActionDecision('${actionId}', 'review')" style="color: #38bdf8; text-decoration: underline; margin-left: 8px; font-weight: bold;">[Deshacer]</a>`;
        }
        const msgText = decisionType === 'verify_updates'
            ? (data.new_status === 'COMPLETED' ? '✅ 0 actualizaciones pendientes: alerta cerrada.' : `ℹ️ Siguen pendientes paquetes (${data.title || ''}).`)
            : `Acción ${actionId} marcada como ${data.new_status}.${undoHtml}`;
        showAgentNotification(msgText, 'success');
        loadAgentActions();
    } catch (err) {
        showAgentNotification('Error: ' + err.message, 'error');
        if (cardEl) {
            cardEl.style.opacity = '1';
            cardEl.style.pointerEvents = 'auto';
        }
    }
}

async function triggerManualScan() {
    const btn = document.getElementById('agent-trigger-scan-btn');
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `⏳ Escaneando chats...`;
    }

    try {
        const res = await fetch('/api/agent/trigger-scan', { method: 'POST' });
        const data = await res.json();
        showAgentNotification(data.message || 'Escaneo iniciado en segundo plano', 'info');
        
        setTimeout(() => {
            loadAgentActions();
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = `⚡ Escanear Ahora`;
            }
        }, 2200);
    } catch (err) {
        showAgentNotification('Error iniciando escaneo: ' + err.message, 'error');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = `⚡ Escanear Ahora`;
        }
    }
}

function showAgentNotification(msg, type = 'info') {
    const toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        if (typeof showToast === 'function') showToast(msg, type);
        return;
    }
    const toast = document.createElement('div');
    toast.className = `agent-toast toast-${type}`;
    toast.innerHTML = msg;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 4500);
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

window.loadAgentActions = loadAgentActions;

function initFirefoxVpnControl() {
    const form = document.getElementById('ff-vpn-form');
    const listEl = document.getElementById('ff-vpn-domains-list');
    if (!form || !listEl) return;

    loadFirefoxVpnSites();

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('ff-vpn-url-input');
        const btn = document.getElementById('ff-vpn-add-btn');
        const rawUrl = (input?.value || '').trim();
        if (!rawUrl) return;

        if (btn) btn.disabled = true;
        try {
            const res = await fetch('/api/firefox-vpn/sites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'add', url: rawUrl })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'No se pudo agregar el sitio');
            }
            if (input) input.value = '';
            renderFirefoxVpnState(data);
            showFirefoxVpnReminder(data.domain, data.already_present ? 'already' : 'added');
        } catch (err) {
            showFirefoxVpnReminder(err.message, 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    });

    listEl.addEventListener('click', async (e) => {
        const removeBtn = e.target.closest('[data-ff-vpn-remove]');
        if (!removeBtn) return;
        const domain = removeBtn.getAttribute('data-ff-vpn-remove');
        if (!domain) return;

        removeBtn.disabled = true;
        try {
            const res = await fetch('/api/firefox-vpn/sites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'remove', domain })
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.error || 'No se pudo quitar el sitio');
            }
            renderFirefoxVpnState(data);
            showFirefoxVpnReminder(domain, 'removed');
        } catch (err) {
            showFirefoxVpnReminder(err.message, 'error');
            removeBtn.disabled = false;
        }
    });
}

async function loadFirefoxVpnSites() {
    try {
        const res = await fetch('/api/firefox-vpn/sites');
        const data = await res.json();
        if (res.ok && data.success) {
            renderFirefoxVpnState(data);
        }
    } catch (err) {
        console.error('Error cargando sitios VPN Firefox:', err);
    }
}

function renderFirefoxVpnState(data) {
    const domains = Array.isArray(data.domains) ? data.domains : [];
    const pill = document.getElementById('ff-vpn-count-pill');
    const listEl = document.getElementById('ff-vpn-domains-list');

    if (pill) {
        pill.textContent = domains.length === 1 ? '1 sitio' : `${domains.length} sitios`;
    }
    if (!listEl) return;

    if (domains.length === 0) {
        listEl.innerHTML = '<span class="ff-vpn-empty">Sin dominios agregados aún.</span>';
        return;
    }

    listEl.innerHTML = domains.map(dom => `
        <span class="ff-vpn-chip">
            <span>${escapeHtml(dom)}</span>
            <button type="button" class="ff-vpn-chip-del" data-ff-vpn-remove="${escapeHtml(dom)}" aria-label="Quitar ${escapeHtml(dom)}" title="Quitar ${escapeHtml(dom)}">×</button>
        </span>
    `).join('');
}

function showFirefoxVpnReminder(target, kind) {
    const box = document.getElementById('ff-vpn-reminder');
    if (!box) return;

    if (kind === 'error') {
        box.className = 'ff-vpn-reminder is-error';
        box.textContent = `⚠️ ${target}`;
        box.hidden = false;
        return;
    }

    const header = kind === 'removed'
        ? `🗑️ Quitaste <strong>${escapeHtml(target)}</strong>.`
        : kind === 'already'
            ? `ℹ️ <strong>${escapeHtml(target)}</strong> ya estaba en la lista (regla sincronizada en <code>user.js</code>).`
            : `✅ Agregado <strong>${escapeHtml(target)}</strong>.`;

    box.className = 'ff-vpn-reminder';
    box.innerHTML = `
        <div>${header} Para aplicarlo:</div>
        <ol class="ff-vpn-steps">
            <li><strong>Reinicia Firefox</strong> (lee la nueva lista al abrir).</li>
            <li>Arriba a la derecha en Firefox, abre <strong><code>&gt;&gt;</code></strong> (o el ícono <strong>VPN</strong>) → verifica <strong>United States</strong> → activa <strong>Turn on VPN</strong>.</li>
            <li>Comprueba en <strong>ipinfo</strong> (<code>MX</code>) y en <strong>${escapeHtml(target)}</strong> (EE.UU.).</li>
        </ol>
    `;
    box.hidden = false;
}

// Actualizar alertas del agente en segundo plano cada 30 segundos solo cuando la pestaña está visible
setInterval(() => {
    if (!document.hidden) loadAgentActions();
}, 30000);
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loadAgentActions();
});

