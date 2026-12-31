/**
 * whatsapp_view.js
 * WhatsApp Monitor Panel for Vromlix Dashboard
 * Reads from whatsapp-bridge data files via /api/whatsapp/* endpoints.
 * Design principles:
 *  - Zero RAM impact: polling every 60s max, no WebSocket.
 *  - Compact: chats list max-height 360px, messages max-height 360px.
 *  - Same section-card / card-header design as rest of dashboard.
 *  - Does NOT open WhatsApp Web automatically – only via explicit button.
 */

(function () {
  'use strict';

  /* -------- State -------- */
  let waChats = [];
  let waActiveJid = null;
  let waActiveContactName = '';
  let waPollInterval = null;
  let waLastMsgCount = 0;

  /* -------- Helpers -------- */
  function fmt(isoStr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      if (isToday) {
        return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString('es-MX', { month: 'short', day: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  function initial(name) {
    if (!name) return '?';
    return name.trim()[0].toUpperCase();
  }

  function isGroup(jid) {
    return jid && jid.includes('@g.us');
  }

  function fmtText(msg) {
    if (!msg) return '';
    const t = msg.type || 'text';
    if (t === 'voice' || t === 'audio') return '🎙️ ' + (msg.text || 'Audio');
    if (t === 'image') return '🖼️ ' + (msg.text || 'Imagen');
    if (t === 'video') return '🎬 ' + (msg.text || 'Video');
    if (t === 'document') return '📄 ' + (msg.text || 'Documento');
    return msg.text || '';
  }

  /* -------- Status badge -------- */
  async function waUpdateStatus() {
    try {
      const r = await fetch('/api/whatsapp/status');
      const d = await r.json();
      const badge = document.getElementById('wa-status-badge');
      if (!badge) return;
      if (d.linked && d.service_active) {
        badge.textContent = '● Vinculado';
        badge.className = 'wa-status-badge wa-status-linked';
      } else if (!d.linked) {
        badge.textContent = '● Sin vincular';
        badge.className = 'wa-status-badge wa-status-unlinked';
      } else {
        badge.textContent = '● Servicio inactivo';
        badge.className = 'wa-status-badge wa-status-unlinked';
      }
    } catch (e) {
      // Silent
    }
  }

  /* -------- Load chats -------- */
  window.waLoadChats = async function () {
    const list = document.getElementById('wa-chats-list');
    if (!list) return;
    waUpdateStatus();
    try {
      const r = await fetch('/api/whatsapp/chats');
      const d = await r.json();
      waChats = d.chats || [];

      if (waChats.length === 0) {
        list.innerHTML = '<div class="wa-loading-msg">Sin chats todavía (vincula el puente primero).</div>';
        return;
      }

      list.innerHTML = waChats.map(chat => {
        const isGrp = isGroup(chat.jid);
        const name = chat.name || chat.jid.split('@')[0];
        const grp = isGrp ? '👥 ' : '';
        const senderPrefix = (isGrp && chat.lastMessageSender) ? `${chat.lastMessageSender}: ` : '';
        const preview = senderPrefix + (fmtText({ type: null, text: chat.lastMessageText }) || '');
        const time = fmt(chat.lastMessageTimestamp);
        const ini = initial(name);
        const jidSafe = encodeURIComponent(chat.jid);
        return `
          <div class="wa-chat-row" onclick="window.waOpenChat('${jidSafe}', '${grp}${name.replace(/'/g, "\\'")}')">
            <div class="wa-chat-avatar">${ini}</div>
            <div class="wa-chat-info">
              <div class="wa-chat-name">${grp}${escHtml(name)}</div>
              <div class="wa-chat-preview">${escHtml(preview.substring(0, 80))}</div>
            </div>
            <div class="wa-chat-time">${time}</div>
          </div>`;
      }).join('');
    } catch (e) {
      list.innerHTML = `<div class="wa-loading-msg">Error cargando chats: ${e.message}</div>`;
    }
  };

  /* -------- Open chat -------- */
  window.waOpenChat = async function (jidEncoded, name) {
    waActiveJid = decodeURIComponent(jidEncoded);
    waActiveContactName = name;

    document.getElementById('wa-chats-panel').style.display = 'none';
    document.getElementById('wa-messages-panel').style.display = '';
    document.getElementById('btn-wa-back').style.display = '';
    document.getElementById('wa-messages-contact-header').textContent = name;

    await waLoadMessages();
  };

  async function waLoadMessages() {
    const list = document.getElementById('wa-messages-list');
    if (!list || !waActiveJid) return;
    try {
      const url = `/api/whatsapp/messages?jid=${encodeURIComponent(waActiveJid)}&limit=40`;
      const r = await fetch(url);
      const d = await r.json();
      const msgs = d.messages || [];

      if (msgs.length === 0) {
        list.innerHTML = '<div class="wa-loading-msg">Sin mensajes guardados aún en este chat.</div>';
        return;
      }

      // Check if there are new messages since last load
      const newCount = msgs.length;
      if (newCount > waLastMsgCount && waLastMsgCount > 0) {
        // New messages arrived
        showWaToast(`${newCount - waLastMsgCount} mensaje(s) nuevo(s) de ${waActiveContactName}`);
      }
      waLastMsgCount = newCount;

      list.innerHTML = msgs.map(msg => {
        const isMe = !!msg.isFromMe;
        const cls = isMe ? 'wa-msg-from-me' : 'wa-msg-from-them';
        const senderName = msg.pushName && msg.pushName !== 'Desconocido' ? msg.pushName : 'Remitente';
        const senderLine = !isMe ? `<div class="wa-msg-sender">👤 ${escHtml(senderName)}</div>` : '';
        const text = fmtText(msg);
        const time = fmt(msg.timestamp);
        const typeTag = (msg.type && msg.type !== 'text') ? '' : '';
        return `
          <div class="wa-msg-bubble ${cls}">
            ${senderLine}
            <div class="wa-msg-text-content">${escHtml(text)}${typeTag}</div>
            <div class="wa-msg-time">${time}</div>
          </div>`;
      }).join('');

      // Scroll to bottom
      list.scrollTop = list.scrollHeight;
    } catch (e) {
      list.innerHTML = `<div class="wa-loading-msg">Error cargando mensajes: ${e.message}</div>`;
    }
  }

  /* -------- Go back to chats list -------- */
  window.waGoBack = function () {
    waActiveJid = null;
    waActiveContactName = '';
    waLastMsgCount = 0;
    document.getElementById('wa-messages-panel').style.display = 'none';
    document.getElementById('wa-chats-panel').style.display = '';
    document.getElementById('btn-wa-back').style.display = 'none';
    window.waLoadChats();
  };

  /* -------- Open in WhatsApp Web -------- */
  window.waOpenWebChat = function () {
    if (!waActiveJid) return;
    // WhatsApp Web URL for specific chat
    let waWebUrl = 'https://web.whatsapp.com/';
    if (waActiveJid.includes('@')) {
      const phone = waActiveJid.split('@')[0];
      if (!isGroup(waActiveJid)) {
        waWebUrl = `https://web.whatsapp.com/send?phone=${phone}`;
      }
    }
    window.open(waWebUrl, '_blank', 'noopener');
  };

  /* -------- Escape HTML -------- */
  function escHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* -------- Toast notification -------- */
  function showWaToast(msg) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast toast-success';
    toast.textContent = '💬 ' + msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  /* -------- Auto polling every 60s -------- */
  function startWaPolling() {
    // Initial load
    window.waLoadChats();
    window.waRefreshCallRecorder();

    // Poll every 60 seconds
    waPollInterval = setInterval(() => {
      if (waActiveJid) {
        // If a chat is open, refresh its messages
        waLoadMessages();
      } else {
        // Refresh chats list silently
        window.waLoadChats();
      }
      window.waRefreshCallRecorder();
    }, 60000);
  }

  /* -------- Call Recorder (Linux PipeWire + Firefox) -------- */
  let waRecState = { recording: false, auto_watch: false, elapsed_sec: 0 };
  let waRecTimerInterval = null;
  let waRecElapsedLocal = 0;

  function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const r = String(s % 60).padStart(2, '0');
    return `${m}:${r}`;
  }

  function fmtBytes(bytes) {
    if (!bytes) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderRecorderControls(data) {
    waRecState = data || waRecState;
    const recBtn = document.getElementById('btn-wa-record-call');
    const recLabel = document.getElementById('wa-record-btn-label');
    const autoBtn = document.getElementById('btn-wa-auto-watch');

    if (recBtn && recLabel) {
      if (waRecState.recording) {
        waRecElapsedLocal = waRecState.elapsed_sec || 0;
        recBtn.classList.add('is-recording');
        recLabel.textContent = `⏹️ Detener (${fmtDuration(waRecElapsedLocal)})`;
        if (!waRecTimerInterval) {
          waRecTimerInterval = setInterval(() => {
            waRecElapsedLocal += 1;
            const lbl = document.getElementById('wa-record-btn-label');
            if (lbl && waRecState.recording) {
              lbl.textContent = `⏹️ Detener (${fmtDuration(waRecElapsedLocal)})`;
            }
          }, 1000);
        }
      } else {
        recBtn.classList.remove('is-recording');
        recLabel.textContent = '🎙️ Grabar Llamada';
        if (waRecTimerInterval) {
          clearInterval(waRecTimerInterval);
          waRecTimerInterval = null;
        }
      }
    }

    if (autoBtn) {
      if (waRecState.auto_watch) {
        autoBtn.classList.add('is-active');
        autoBtn.textContent = '🤖 Auto-Firefox: ON';
      } else {
        autoBtn.classList.remove('is-active');
        autoBtn.textContent = '🤖 Auto-Firefox: OFF';
      }
    }
  }

  let waAllRecordings = [];
  let waRecFilterType = 'all';
  let waRecSearchQuery = '';

  function applyRecordingsFilter() {
    const list = document.getElementById('wa-recordings-list');
    const countBadge = document.getElementById('wa-recordings-count');
    const all = waAllRecordings || [];
    if (countBadge) countBadge.textContent = String(all.length);
    if (!list) return;

    const q = (waRecSearchQuery || '').trim().toLowerCase();
    const filtered = all.filter(rec => {
      if (waRecFilterType === 'calls' && !rec.is_call) return false;
      if (waRecFilterType === 'uploads' && rec.is_call) return false;
      if (q && !(rec.filename || '').toLowerCase().includes(q)) return false;
      return true;
    });

    if (all.length === 0) {
      list.innerHTML = '<div class="wa-loading-msg">Aún no hay grabaciones guardadas ni audios subidos.</div>';
      return;
    }

    if (filtered.length === 0) {
      list.innerHTML = '<div class="wa-loading-msg">Ninguna grabación coincide con el filtro seleccionado.</div>';
      return;
    }

    list.innerHTML = filtered.map(rec => {
      const fnEnc = encodeURIComponent(rec.filename);
      const fnEsc = escHtml(rec.filename);
      const statusHtml = rec.microclip
        ? '<span class="wa-rec-badge wa-rec-ok">🧷 Micro-clip (&lt;30s)</span>'
        : rec.transcribed
          ? '<span class="wa-rec-badge wa-rec-ok">✅ Transcrito</span>'
          : '<span class="wa-rec-badge wa-rec-pending">⏳ En proceso / Sin nota</span>';
      const sourceLabel = rec.is_call ? 'Llamada Linux' : 'Celular / Subido';
      const obsLink = rec.note_path
        ? `<a class="wa-rec-action-btn" href="/api/open-note?path=${encodeURIComponent(rec.note_path)}" data-obsidian-path="${escHtml(rec.note_path)}" target="_blank" rel="noopener" onclick="window.openObsidianNote(event, this.dataset.obsidianPath)" title="Abrir nota en Obsidian">🧠 Obsidian</a>`
        : '';
      return `
        <div class="wa-rec-item">
          <div class="wa-rec-meta">
            <div class="wa-rec-name">${rec.is_call ? '📞' : '🎙️'} ${fnEsc}</div>
            <div class="wa-rec-sub">${sourceLabel} · ${fmt(rec.mtime)} · ${fmtBytes(rec.size_bytes)} · ${statusHtml}</div>
          </div>
          <div class="wa-rec-controls">
            <audio class="wa-rec-audio" controls preload="none" src="/api/whatsapp/call-audio?file=${fnEnc}"></audio>
            <button type="button" class="wa-rec-action-btn" onclick="window.waViewTranscript('${fnEnc}')">📝 Texto</button>
            <button type="button" class="wa-rec-action-btn" onclick="window.waRetranscribeRecording('${fnEnc}')" title="Re-transcribir audio con filtro anti-alucinaciones">🔄</button>
            ${obsLink}
          </div>
        </div>`;
    }).join('');
  }

  window.waRetranscribeRecording = async function (fnEncoded) {
    const filename = decodeURIComponent(fnEncoded || '');
    if (!filename) return;
    try {
      showWaToast(`🔄 Re-transcribiendo "${filename}" en segundo plano...`);
      const r = await fetch('/api/audio/retranscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename })
      });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || 'Error al re-transcribir');
      setTimeout(window.waRefreshCallRecorder, 12000);
    } catch (e) {
      showWaToast(`Error: ${e.message}`);
    }
  };

  window.waFilterRecordings = function (filterType) {
    waRecFilterType = filterType || 'all';
    document.querySelectorAll('.wa-rec-chip').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-rec-filter') === waRecFilterType);
    });
    applyRecordingsFilter();
  };

  window.waSearchRecordings = function (query) {
    waRecSearchQuery = query || '';
    applyRecordingsFilter();
  };

  function renderRecordingsList(recordings) {
    waAllRecordings = recordings || [];
    applyRecordingsFilter();
  }

  window.waRefreshCallRecorder = async function () {
    try {
      const r = await fetch('/api/whatsapp/call-recorder/status');
      const d = await r.json();
      renderRecorderControls(d);
      renderRecordingsList(d.recordings || []);
    } catch (e) {
      // Silent
    }
  };

  window.waToggleCallRecording = async function () {
    const btn = document.getElementById('btn-wa-record-call');
    if (btn) btn.disabled = true;
    try {
      if (waRecState.recording) {
        const r = await fetch('/api/whatsapp/call-recorder/stop', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        });
        const d = await r.json();
        if (d.success) {
          showWaToast(`Llamada guardada (${d.filename}). Transcribiendo en segundo plano...`);
          const drawer = document.getElementById('wa-recordings-drawer');
          if (drawer) drawer.open = true;
          // Refresh again after transcription likely completes
          setTimeout(window.waRefreshCallRecorder, 8000);
          setTimeout(window.waRefreshCallRecorder, 20000);
        } else {
          showWaToast(d.error || 'Error deteniendo grabación');
        }
      } else {
        const contact = waActiveContactName ? waActiveContactName.replace(/^👥\s*/, '') : '';
        const r = await fetch('/api/whatsapp/call-recorder/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contact })
        });
        const d = await r.json();
        if (d.success) {
          showWaToast('Grabando llamada (ambas voces). Usa audífonos para evitar eco.');
        } else {
          showWaToast(d.error || 'No se pudo iniciar la grabación');
        }
      }
    } catch (e) {
      showWaToast('Error comunicando con grabador: ' + e.message);
    } finally {
      if (btn) btn.disabled = false;
      await window.waRefreshCallRecorder();
    }
  };

  window.waToggleAutoWatch = async function () {
    const next = !waRecState.auto_watch;
    try {
      const r = await fetch('/api/whatsapp/call-recorder/auto-watch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next })
      });
      const d = await r.json();
      if (d.success) {
        showWaToast(d.auto_watch
          ? 'Auto-grabación de llamadas en Firefox ACTIVADA.'
          : 'Auto-grabación de llamadas en Firefox desactivada.');
      }
      await window.waRefreshCallRecorder();
    } catch (e) {
      showWaToast('Error cambiando Auto-Firefox: ' + e.message);
    }
  };

  window.waViewTranscript = async function (fnEncoded) {
    const fn = decodeURIComponent(fnEncoded);
    const viewer = document.getElementById('wa-transcript-viewer');
    const titleEl = document.getElementById('wa-transcript-title');
    const textEl = document.getElementById('wa-transcript-text');
    const obsEl = document.getElementById('wa-transcript-obsidian-link');
    if (!viewer || !textEl) return;

    titleEl.textContent = `📝 ${fn}`;
    textEl.textContent = 'Cargando transcripción...';
    viewer.style.display = '';
    if (obsEl) obsEl.style.display = 'none';

    try {
      const r = await fetch(`/api/whatsapp/call-note?file=${fnEncoded}`);
      const d = await r.json();
      if (d.transcribed) {
        textEl.textContent = d.content || '(Nota vacía)';
        if (obsEl && d.note_path) {
          obsEl.href = `/api/open-note?path=${encodeURIComponent(d.note_path)}`;
          obsEl.onclick = (evt) => window.openObsidianNote(evt, d.note_path);
          obsEl.style.display = '';
        }
      } else {
        textEl.textContent = '⏳ La transcripción aún está procesándose o no se encontró nota en Obsidian todavía. Intenta de nuevo en unos segundos.';
      }
    } catch (e) {
      textEl.textContent = 'Error cargando transcripción: ' + e.message;
    }
  };

  window.waCloseTranscript = function () {
    const viewer = document.getElementById('wa-transcript-viewer');
    if (viewer) viewer.style.display = 'none';
  };

  /* -------- Dynamic Audio Glossary UI (Zero-Terminal) -------- */
  window.waLoadGlossary = async function () {
    const list = document.getElementById('wa-glossary-list');
    const badge = document.getElementById('wa-glossary-count');
    if (!list) return;
    try {
      const r = await fetch('/api/audio-glossary');
      const d = await r.json();
      if (!d.success || !d.glossary) {
        list.innerHTML = '<div class="wa-loading-msg">No se pudo cargar el glosario.</div>';
        return;
      }
      const aliases = d.glossary.phonetic_aliases || [];
      const globals = d.glossary.global_terms || [];
      if (badge) badge.textContent = String(aliases.length);

      const aliasRows = aliases.map(a => {
        const vars = (a.variants || []).join(', ');
        const clue = a.context_clue ? ` <span style="opacity:0.75;">(${escHtml(a.context_clue)})</span>` : '';
        return `<div class="wa-rec-item" style="padding:8px 10px;">
          <div class="wa-rec-meta">
            <div class="wa-rec-name">✅ <b>${escHtml(a.canonical)}</b> ← <span style="color:var(--text-muted);">${escHtml(vars)}</span></div>
            <div class="wa-rec-sub">${clue || 'Desambiguación contextual activa'}</div>
          </div>
        </div>`;
      }).join('');

      const termsLine = `<div style="font-size:0.78rem; color:var(--text-muted); padding:6px 4px;">
        <b>Términos globales (${globals.length}):</b> ${escHtml(globals.join(', '))}
      </div>`;

      list.innerHTML = aliasRows + termsLine;
    } catch (e) {
      list.innerHTML = `<div class="wa-loading-msg">Error cargando glosario: ${escHtml(e.message)}</div>`;
    }
  };

  window.waSaveGlossaryAlias = async function () {
    const wrongEl = document.getElementById('wa-glossary-wrong');
    const rightEl = document.getElementById('wa-glossary-right');
    const wrong = (wrongEl ? wrongEl.value : '').trim();
    const right = (rightEl ? rightEl.value : '').trim();

    if (!right || !wrong) {
      showWaToast('Escribe la confusión y la palabra correcta.');
      return;
    }

    try {
      const r = await fetch('/api/audio-glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_alias',
          canonical: right,
          variants: wrong
        })
      });
      const d = await r.json();
      if (d.success) {
        if (wrongEl) wrongEl.value = '';
        if (rightEl) rightEl.value = '';
        showWaToast(`Regla guardada: "${wrong}" → "${right}"`);
        await window.waLoadGlossary();
      } else {
        showWaToast(d.error || 'Error guardando regla');
      }
    } catch (e) {
      showWaToast('Error guardando glosario: ' + e.message);
    }
  };

  window.waQuickAddAlias = async function (wrongEncoded, rightEncoded) {
    const wrong = decodeURIComponent(wrongEncoded);
    const right = decodeURIComponent(rightEncoded);
    try {
      const r = await fetch('/api/audio-glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_alias', canonical: right, variants: wrong })
      });
      const d = await r.json();
      if (d.success) {
        showWaToast(`Regla agregada: "${wrong}" → "${right}"`);
        await window.waLoadGlossary();
        await window.waAuditTranscripts();
      } else {
        showWaToast(d.error || 'Error guardando regla');
      }
    } catch (e) {
      showWaToast('Error guardando regla: ' + e.message);
    }
  };

  window.waAuditTranscripts = async function () {
    const box = document.getElementById('wa-glossary-audit');
    if (!box) return;
    box.style.display = '';
    box.innerHTML = '<div class="wa-loading-msg">Analizando coherencia de transcripciones con Gemini Flash-Lite...</div>';
    try {
      const r = await fetch('/api/audio-glossary?audit=1');
      const d = await r.json();
      const items = d.audit_issues || [];
      const st = d.audit_stats || {};
      const statsBanner = st.eligible_total
        ? `<div style="font-size:0.78rem; color:var(--text-muted); padding:2px 4px 6px 4px;">🧠 Cobertura IA: <b>${st.audited || 0} / ${st.eligible_total}</b> transcripciones analizadas</div>`
        : '';
      if (items.length === 0) {
        box.innerHTML = `${statsBanner}<div class="wa-loading-msg">✅ No se detectaron incoherencias ni confusiones fonéticas en las transcripciones auditadas.</div>`;
        return;
      }
      box.innerHTML = statsBanner + items.map(it => {
        const issuesStr = (it.issues || []).join(' • ');
        const sugBtns = (it.suggestions || []).map(s => {
          const wEnc = encodeURIComponent(s.wrong || '');
          const rEnc = encodeURIComponent(s.right || '');
          return `<button type="button" class="wa-rec-action-btn" style="margin-top:4px;" onclick="window.waQuickAddAlias('${wEnc}', '${rEnc}')">➕ "${escHtml(s.wrong)}" → "${escHtml(s.right)}"</button>`;
        }).join(' ');
        return `<div class="wa-rec-item" style="padding:8px 10px; border-left:3px solid #f59e0b;">
          <div class="wa-rec-meta">
            <div class="wa-rec-name">⚠️ <b>${escHtml(it.contact)}</b> — ${escHtml(it.filename)}</div>
            <div class="wa-rec-sub">${escHtml(issuesStr)} ${it.date ? '· ' + escHtml(it.date) : ''}</div>
            <div style="font-size:0.78rem; color:var(--text-muted); margin-top:4px;">"${escHtml(it.snippet)}"</div>
            ${sugBtns ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">${sugBtns}</div>` : ''}
          </div>
        </div>`;
      }).join('');
    } catch (e) {
      box.innerHTML = `<div class="wa-loading-msg">Error auditando chats: ${escHtml(e.message)}</div>`;
    }
  };

  /* -------- Forensic WhatsApp ZIP Ingest Modal -------- */
  let waZipLastUploadPayload = null;

  window.waOpenZipIngestDialog = function () {
    const dlg = document.getElementById('wa-zip-dialog');
    if (!dlg) return;
    waZipLastUploadPayload = null;
    if (typeof dlg.showModal === 'function') {
      dlg.showModal();
    } else {
      dlg.setAttribute('open', 'open');
    }
    window.waScanZipIngest();
  };

  window.waScanZipIngest = async function (uploadPayload = null) {
    const list = document.getElementById('wa-zip-preview-list');
    const confirmBtn = document.getElementById('btn-wa-zip-confirm');
    if (!list) return;
    if (uploadPayload) waZipLastUploadPayload = uploadPayload;
    list.innerHTML = '<div class="wa-loading-msg">🔍 Auditando archivos .zip (simulación segura sin cambios)...</div>';
    if (confirmBtn) confirmBtn.disabled = true;

    try {
      const body = Object.assign({ mode: 'dry_run' }, waZipLastUploadPayload || {});
      const r = await fetch('/api/whatsapp/ingest-zips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const d = await r.json();
      if (!d.success) {
        list.innerHTML = `<div class="wa-loading-msg">⚠️ ${escHtml(d.error || 'Error analizando .zip')}</div>`;
        return;
      }
      const items = d.results || [];
      if (items.length === 0) {
        list.innerHTML = '<div class="wa-loading-msg">✅ No hay archivos .zip nuevos de WhatsApp pendientes en Descargas ni en Notas.</div>';
        return;
      }
      let readyCount = 0;
      list.innerHTML = items.map(it => {
        const isBlocked = it.status === 'blocked_ambiguous';
        if (!isBlocked) readyCount += 1;
        const badgeCls = isBlocked ? 'wa-zip-badge-warn' : 'wa-zip-badge-ok';
        const badgeTxt = isBlocked ? '⚠️ Conflicto de carpeta' : '🟢 Listo para fusionar';
        const tzTxt = it.timezone_shift_hours ? ` · ajuste horario ${it.timezone_shift_hours}h CST` : '';
        return `
          <div class="wa-zip-row">
            <div class="wa-zip-row-top">
              <strong>${escHtml(it.chat_name || it.zip)}</strong>
              <span class="wa-zip-badge ${badgeCls}">${badgeTxt}</span>
            </div>
            <div class="wa-zip-row-sub">Archivo: <code>${escHtml(it.zip)}</code> → Carpeta: <code>${escHtml(it.target_dir || it.reason || '?')}</code></div>
            <div class="wa-zip-row-stats">+${it.added_messages || 0} mensajes nuevos · ${it.skipped_duplicates || 0} duplicados omitidos · +${it.new_media || 0} adjuntos (+${it.new_audios || 0} audios)${escHtml(tzTxt)}</div>
          </div>`;
      }).join('');
      if (confirmBtn) confirmBtn.disabled = (readyCount === 0);
    } catch (e) {
      list.innerHTML = `<div class="wa-loading-msg">Error de red: ${escHtml(e.message)}</div>`;
    }
  };

  window.waUploadZipFile = function (input) {
    const file = input?.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      showWaToast('Selecciona un archivo .zip válido.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      window.waScanZipIngest({ filename: file.name, zip_base64: reader.result });
      input.value = '';
    };
    reader.readAsDataURL(file);
  };

  window.waExecuteZipIngest = async function () {
    const list = document.getElementById('wa-zip-preview-list');
    const confirmBtn = document.getElementById('btn-wa-zip-confirm');
    if (confirmBtn) confirmBtn.disabled = true;
    if (list) list.innerHTML = '<div class="wa-loading-msg">⚙️ Creando respaldo previo, fusionando chats y transcribiendo audios nuevos...</div>';

    try {
      const body = Object.assign({ mode: 'execute' }, waZipLastUploadPayload || {});
      const r = await fetch('/api/whatsapp/ingest-zips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const d = await r.json();
      if (!d.success) {
        if (list) list.innerHTML = `<div class="wa-loading-msg">❌ Error: ${escHtml(d.error || 'falló la fusión')}</div>`;
        return;
      }
      waZipLastUploadPayload = null;
      const items = d.results || [];
      if (list) {
        list.innerHTML = `<div class="wa-zip-row" style="border-color:#25D366;">
          <div class="wa-zip-row-top"><strong>✅ Fusión completada (${items.length} ZIP)</strong></div>
          <div class="wa-zip-row-sub">Respaldo previo: <code>${escHtml(d.backup_dir || 'guardado')}</code></div>
          <div class="wa-zip-row-stats">Los .zip de Descargas se movieron a <code>Descargas/WhatsApp_Procesados</code>. ${d.sweep_ran ? 'Audios nuevos transcritos y sincronizados.' : ''}</div>
        </div>` + items.map(it => `
          <div class="wa-zip-row">
            <div class="wa-zip-row-top"><strong>${escHtml(it.chat_name || it.zip)}</strong><span>${escHtml(it.status)}</span></div>
            <div class="wa-zip-row-stats">+${it.added_messages || 0} mensajes sumados · ${it.skipped_duplicates || 0} duplicados filtrados · +${it.new_media || 0} adjuntos</div>
          </div>`).join('');
      }
      showWaToast(`ZIPs fusionados con respaldo (${items.length})`);
      window.waLoadChats();
    } catch (e) {
      if (list) list.innerHTML = `<div class="wa-loading-msg">Error: ${escHtml(e.message)}</div>`;
    }
  };

  /* -------- Init on DOMContentLoaded -------- */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      startWaPolling();
      window.waLoadGlossary();
    });
  } else {
    // Small delay to let app.js finish first
    setTimeout(() => {
      startWaPolling();
      window.waLoadGlossary();
    }, 1500);
  }
})();
