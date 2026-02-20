// app.js — SSH Control Center Frontend
// Handles 3-screen flow: Language → Agent Select → SSH Terminal

// ─── i18n ──────────────────────────────────────────────────────────────────
const STRINGS = {
    en: {
        langTitle: 'Choose Language', langSub: 'Select your preferred language to continue',
        appName: 'SSH Control Center', connecting: 'Connecting...', connected: 'Connected',
        disconnected: 'Disconnected',
        selectAgent: 'Select Agent', selectAgentSub: 'Choose one or multiple agents to control via SSH',
        selectAll: 'Select All', deselectAll: 'Deselect All', connect: 'Connect →',
        waitingAgents: 'Waiting for agents...', waitingAgentsSub: 'Run agent.py on target machines to connect',
        session: 'Session Active', targets: 'Targets',
        asyncMode: 'Async mode', asyncHint: '(for launching apps without freezing)',
        cmdPlaceholder: 'Enter command... or async: notepad.exe',
        run: 'Run', quick: 'Quick:',
        sysConnected: 'Connected to server', sysDisconnected: 'Disconnected from server',
        cmdSent: 'Command sent to', agentsLabel: 'agent(s)',
        noTarget: 'No targets selected.', noCmd: 'Command is empty.',
        asyncBadge: '[ASYNC]', exitCode: 'Exit code',
        notifConnected: 'Agent connected', notifDisconnected: 'Agent disconnected',
        notifConnectedBody: 'is now online', notifDisconnectedBody: 'went offline'
    },
    ru: {
        langTitle: 'Выбор языка', langSub: 'Выберите предпочитаемый язык для продолжения',
        appName: 'SSH Control Center', connecting: 'Подключение...', connected: 'Подключено',
        disconnected: 'Отключено',
        selectAgent: 'Выбор агента', selectAgentSub: 'Выберите одного или нескольких агентов для управления через SSH',
        selectAll: 'Выбрать всех', deselectAll: 'Снять выбор', connect: 'Подключить →',
        waitingAgents: 'Ожидание агентов...', waitingAgentsSub: 'Запустите agent.py на целевых машинах',
        session: 'Сессия активна', targets: 'Цели',
        asyncMode: 'Async режим', asyncHint: '(для запуска приложений без зависания)',
        cmdPlaceholder: 'Введите команду... или async: notepad.exe',
        run: 'Выполнить', quick: 'Быстро:',
        sysConnected: 'Подключено к серверу', sysDisconnected: 'Соединение потеряно',
        cmdSent: 'Команда отправлена', agentsLabel: 'агент(ам)',
        noTarget: 'Нет выбранных целей.', noCmd: 'Команда пуста.',
        asyncBadge: '[ASYNC]', exitCode: 'Код выхода',
        notifConnected: 'Агент подключился', notifDisconnected: 'Агент отключился',
        notifConnectedBody: 'онлайн', notifDisconnectedBody: 'вышел из сети'
    }
};

let lang = localStorage.getItem('ssh_lang') || 'en';

function t(key) { return (STRINGS[lang] && STRINGS[lang][key]) || key; }

function applyLang() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        el.textContent = t(key);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
}

function setLang(l) {
    lang = l;
    localStorage.setItem('ssh_lang', l);
    applyLang();
    goAgentScreen();
}

// ─── Screen navigation ──────────────────────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}
function goLang() { showScreen('lang-screen'); }
function goAgentScreen() { showScreen('agent-screen'); applyLang(); renderAgentList(); }
function goAgents() { showScreen('agent-screen'); applyLang(); }

// ─── Notifications ────────────────────────────────────────────────────────────
function requestNotifPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

// Show browser notification OR fallback to in-app toast
function showNotif(title, body, type = 'connect') {
    // In-app toast (always shown)
    showToast(title, body, type);

    // Browser notification (only if permitted and tab not focused)
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        const icon = type === 'connect' ? '🟢' : '🔴';
        try {
            new Notification(`${icon} ${title}`, { body, icon: '/favicon.ico', silent: false });
        } catch (e) { /* ignore */ }
    }
}

// ─── In-app Toast ─────────────────────────────────────────────────────────────
let _toastContainer = null;
function getToastContainer() {
    if (!_toastContainer) {
        _toastContainer = document.createElement('div');
        _toastContainer.id = 'toast-container';
        _toastContainer.style.cssText = [
            'position:fixed', 'top:70px', 'right:20px', 'z-index:9999',
            'display:flex', 'flex-direction:column', 'gap:10px', 'pointer-events:none'
        ].join(';');
        document.body.appendChild(_toastContainer);
    }
    return _toastContainer;
}

function showToast(title, body, type = 'connect') {
    const colors = {
        connect: { border: '#22c55e', icon: '🟢', glow: 'rgba(34,197,94,0.25)' },
        disconnect: { border: '#ef4444', icon: '🔴', glow: 'rgba(239,68,68,0.25)' },
        info: { border: '#6366f1', icon: 'ℹ️', glow: 'rgba(99,102,241,0.25)' }
    };
    const c = colors[type] || colors.info;

    const toast = document.createElement('div');
    toast.style.cssText = [
        'pointer-events:all',
        'background:rgba(15,16,32,0.95)',
        `border:1px solid ${c.border}`,
        `box-shadow:0 0 20px ${c.glow}`,
        'border-radius:12px',
        'padding:14px 18px',
        'display:flex', 'align-items:flex-start', 'gap:12px',
        'min-width:260px', 'max-width:320px',
        'backdrop-filter:blur(20px)',
        'font-family:Inter,sans-serif',
        'animation:toastIn 0.3s cubic-bezier(.34,1.56,.64,1) both',
        'cursor:pointer'
    ].join(';');

    toast.innerHTML = `
        <span style="font-size:20px;flex-shrink:0;margin-top:1px">${c.icon}</span>
        <div>
          <div style="font-size:13px;font-weight:600;color:#e2e8f0;margin-bottom:3px">${esc(title)}</div>
          <div style="font-size:12px;color:#94a3b8">${esc(body)}</div>
        </div>
        <span style="margin-left:auto;color:#475569;font-size:16px;flex-shrink:0" onclick="this.closest('div').remove()">✕</span>
    `;

    // Auto dismiss after 4s
    const dismiss = () => {
        toast.style.animation = 'toastOut 0.25s ease forwards';
        setTimeout(() => toast.remove(), 260);
    };
    setTimeout(dismiss, 4000);
    toast.addEventListener('click', dismiss);

    getToastContainer().appendChild(toast);

    // Inject keyframes once
    if (!document.getElementById('toast-style')) {
        const style = document.createElement('style');
        style.id = 'toast-style';
        style.textContent = `
            @keyframes toastIn  { from { opacity:0; transform:translateX(40px) scale(.95); } to { opacity:1; transform:none; } }
            @keyframes toastOut { from { opacity:1; transform:none; } to { opacity:0; transform:translateX(40px) scale(.9); } }
        `;
        document.head.appendChild(style);
    }
}

// ─── Socket.IO ─────────────────────────────────────────────────────────────
const socket = io();
let agents = {};        // { id: { id, hostname, username, os, platform } }
let prevAgentIds = new Set(); // Track previous state to detect join/leave
let selectedIds = new Set();

// ─── Agent Aliases (custom names) ──────────────────────────────────────────────────
const ALIAS_KEY = 'ssh_aliases'; // localStorage key

// Get stored aliases object: { 'hostname:username': 'Custom Name' }
function loadAliases() {
    try { return JSON.parse(localStorage.getItem(ALIAS_KEY) || '{}'); }
    catch { return {}; }
}
function saveAliases(obj) {
    localStorage.setItem(ALIAS_KEY, JSON.stringify(obj));
}
// Stable key per agent (socket ID changes on reconnect, hostname:username stays)
function agentKey(agent) { return `${agent.hostname}:${agent.username}`; }
// Get display name: alias if set, otherwise hostname
function getAlias(agent) {
    return loadAliases()[agentKey(agent)] || agent.hostname;
}
// Set alias for an agent
function setAlias(agent, name) {
    const aliases = loadAliases();
    if (name.trim()) aliases[agentKey(agent)] = name.trim();
    else delete aliases[agentKey(agent)]; // empty = reset to hostname
    saveAliases(aliases);
}

socket.on('connect', () => {
    setConnStatus(true);
});
socket.on('disconnect', () => {
    setConnStatus(false);
    addSysLine(t('sysDisconnected'), 'err');
});

// Server pushes full agent list whenever it changes
socket.on('agents:list', (list) => {
    const newIds = new Set(list.map(a => a.id));

    // Detect newly connected agents
    list.forEach(a => {
        if (!prevAgentIds.has(a.id) && prevAgentIds.size > 0) {
            // Skip on initial load (prevAgentIds is empty)
            showNotif(
                t('notifConnected'),
                `${a.hostname} (${a.username}) ${t('notifConnectedBody')}`,
                'connect'
            );
        }
    });

    // Detect disconnected agents
    prevAgentIds.forEach(id => {
        if (!newIds.has(id) && agents[id]) {
            showNotif(
                t('notifDisconnected'),
                `${agents[id].hostname} (${agents[id].username}) ${t('notifDisconnectedBody')}`,
                'disconnect'
            );
        }
    });

    prevAgentIds = newIds;
    agents = {};
    list.forEach(a => { agents[a.id] = a; });
    // Remove selected IDs that no longer exist
    selectedIds.forEach(id => { if (!agents[id]) selectedIds.delete(id); });
    renderAgentList();
    updateSSHSidebar();
    updateConnectBtn();
});

// Receive command output
socket.on('command:output', (data) => {
    const agent = agents[data.agentId] || { hostname: data.agentId, username: '?' };
    appendOutput(agent, data);
});

// ─── Connection status ──────────────────────────────────────────────────────
function setConnStatus(ok) {
    const dot = document.getElementById('conn-dot');
    const label = document.getElementById('conn-label');
    if (!dot || !label) return;
    dot.className = 'conn-indicator ' + (ok ? 'green' : 'red');
    label.textContent = ok ? t('connected') : t('disconnected');
}

// ─── Agent list rendering ───────────────────────────────────────────────────
function renderAgentList() {
    const grid = document.getElementById('agents-grid');
    const empty = document.getElementById('agents-empty');
    const list = Object.values(agents);

    if (!grid) return;

    if (list.length === 0) {
        grid.classList.add('hidden');
        empty.classList.remove('hidden');
        return;
    }
    empty.classList.add('hidden');
    grid.classList.remove('hidden');

    grid.innerHTML = '';
    list.forEach(agent => {
        const sel = selectedIds.has(agent.id);
        const card = document.createElement('div');
        card.className = 'agent-card glass' + (sel ? ' selected' : '');
        card.id = 'card-' + agent.id;

        const icon = agent.platform === 'win32' ? '🖥️' : agent.platform === 'darwin' ? '🍎' : '🐧';
        const connTime = new Date(agent.connectedAt).toLocaleTimeString();
        const alias = getAlias(agent); // custom name or hostname
        const hasAlias = alias !== agent.hostname;

        card.innerHTML = `
      <div class="agent-check"></div>
      <div class="agent-avatar">${icon}</div>
      <div class="agent-name-row">
        <div class="agent-hostname">${esc(alias)}</div>
        <button class="btn-rename" title="Rename" onclick="event.stopPropagation(); openRenameModal('${esc(agent.id)}')">✏️</button>
      </div>
      <div class="agent-user">👤 ${esc(agent.username)}${hasAlias ? ` <span style="opacity:.45;font-size:11px">(${esc(agent.hostname)})</span>` : ''}</div>
      <div class="agent-meta">
        <span class="tag green">● Online</span>
        <span class="tag">${esc(agent.os)}</span>
        <span class="tag">${connTime}</span>
      </div>
    `;
        card.onclick = () => toggleAgent(agent.id);
        grid.appendChild(card);
    });
}

function toggleAgent(id) {
    if (selectedIds.has(id)) {
        selectedIds.delete(id);
    } else {
        selectedIds.add(id);
    }
    renderAgentList();
    updateConnectBtn();
}

function toggleSelectAll() {
    const all = Object.keys(agents);
    if (selectedIds.size === all.length) {
        selectedIds.clear();
        document.getElementById('btn-select-all').querySelector('[data-i18n]').setAttribute('data-i18n', 'selectAll');
        document.getElementById('btn-select-all').querySelector('[data-i18n]').textContent = t('selectAll');
    } else {
        all.forEach(id => selectedIds.add(id));
        document.getElementById('btn-select-all').querySelector('[data-i18n]').setAttribute('data-i18n', 'deselectAll');
        document.getElementById('btn-select-all').querySelector('[data-i18n]').textContent = t('deselectAll');
    }
    renderAgentList();
    updateConnectBtn();
}

function updateConnectBtn() {
    const btn = document.getElementById('btn-connect');
    if (btn) btn.disabled = selectedIds.size === 0;
}

// ─── Go to SSH screen ───────────────────────────────────────────────────────
function goSSH() {
    if (selectedIds.size === 0) return;
    const names = [...selectedIds].map(id => agents[id] ? getAlias(agents[id]) : id).join(', ');
    document.getElementById('session-label').textContent = `@ ${names}`;
    updateSSHSidebar();
    showScreen('ssh-screen');
    applyLang();
    document.getElementById('cmd-input').focus();
    addSysLine(`Connected to → ${names}`);
}

function updateSSHSidebar() {
    const list = document.getElementById('ssh-targets-list');
    if (!list) return;
    list.innerHTML = '';
    selectedIds.forEach(id => {
        const agent = agents[id];
        if (!agent) return;
        const el = document.createElement('div');
        el.className = 'sidebar-agent active';
        const alias = getAlias(agent);
        const sub = alias !== agent.hostname ? agent.hostname : agent.username;
        el.innerHTML = `<div class="sidebar-dot"></div><div>${esc(alias)}<br><small style="opacity:.45">${esc(sub)}</small></div>`;
        list.appendChild(el);
    });
}

// ─── Rename Modal ─────────────────────────────────────────────────────────────
function openRenameModal(agentId) {
    const agent = agents[agentId];
    if (!agent) return;

    // Remove existing modal if any
    document.getElementById('rename-modal')?.remove();

    const current = getAlias(agent);
    const overlay = document.createElement('div');
    overlay.id = 'rename-modal';
    overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:10000',
        'display:flex', 'align-items:center', 'justify-content:center',
        'background:rgba(0,0,0,0.6)', 'backdrop-filter:blur(6px)',
        'animation:toastIn .2s ease both'
    ].join(';');

    overlay.innerHTML = `
        <div style="
            background:#0f1020; border:1px solid rgba(99,102,241,0.4);
            box-shadow:0 0 40px rgba(99,102,241,0.2);
            border-radius:16px; padding:28px 32px; min-width:320px;
            font-family:Inter,sans-serif; animation:toastIn .25s ease both;
        ">
            <div style="font-size:15px;font-weight:700;color:#e2e8f0;margin-bottom:6px">✏️ Rename Agent</div>
            <div style="font-size:12px;color:#64748b;margin-bottom:18px">${esc(agent.hostname)} (${esc(agent.username)})</div>
            <input id="rename-input" type="text"
                value="${esc(current)}"
                placeholder="${esc(agent.hostname)}"
                style="width:100%;background:rgba(0,0,0,0.4);border:1px solid rgba(99,102,241,0.4);
                    border-radius:8px;padding:10px 14px;color:#e2e8f0;font-size:14px;
                    font-family:Inter,sans-serif;outline:none;box-sizing:border-box;"
            />
            <div style="display:flex;gap:10px;margin-top:16px;justify-content:flex-end">
                <button onclick="document.getElementById('rename-modal').remove()"
                    style="background:transparent;border:1px solid #334155;border-radius:8px;
                    padding:8px 18px;color:#94a3b8;cursor:pointer;font-family:Inter,sans-serif;font-size:13px">
                    Cancel
                </button>
                <button onclick="applyRename('${agentId}')"
                    style="background:#6366f1;border:none;border-radius:8px;
                    padding:8px 20px;color:#fff;cursor:pointer;font-weight:600;
                    font-family:Inter,sans-serif;font-size:13px">
                    Save
                </button>
            </div>
        </div>
    `;

    // Close on backdrop click
    overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);

    // Focus + select all text
    setTimeout(() => {
        const inp = document.getElementById('rename-input');
        if (inp) { inp.focus(); inp.select(); }
    }, 50);

    // Enter = save, Escape = cancel
    document.getElementById('rename-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyRename(agentId);
        if (e.key === 'Escape') overlay.remove();
    });
}

function applyRename(agentId) {
    const agent = agents[agentId];
    const inp = document.getElementById('rename-input');
    if (!agent || !inp) return;
    setAlias(agent, inp.value);
    document.getElementById('rename-modal')?.remove();
    renderAgentList(); // Refresh cards with new name
    updateSSHSidebar();
}

// ─── Command sending ────────────────────────────────────────────────────────
let cmdHistory = [];
let histPos = -1;

function sendCommand() {
    const input = document.getElementById('cmd-input');
    const raw = input.value.trim();
    if (!raw) return;

    const isAsync = document.getElementById('async-toggle').checked;
    const command = isAsync ? `async: ${raw}` : raw;

    // Save to history
    cmdHistory.unshift(raw);
    histPos = -1;

    // Determine targets
    const targets = selectedIds.size > 0
        ? [...selectedIds]
        : ['all'];

    const commandId = Date.now().toString(36) + Math.random().toString(36).slice(2);

    // Show sent line in terminal
    const asyncLabel = isAsync ? ` <span class="t-async">${t('asyncBadge')}</span>` : '';
    appendRaw(`<span class="t-cmd">$ ${esc(raw)}</span>${asyncLabel} → <span class="t-label">${targets.length} ${t('agentsLabel')}</span>`);

    // Send to server
    socket.emit('dashboard:sendCommand', { targets, command, commandId });
    input.value = '';
}

// Key bindings: Enter to run, Up/Down for history
document.addEventListener('DOMContentLoaded', () => {
    applyLang();
    requestNotifPermission(); // Ask for browser notification permission
    const input = document.getElementById('cmd-input');
    if (input) {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { sendCommand(); }
            if (e.key === 'ArrowUp') {
                if (histPos < cmdHistory.length - 1) histPos++;
                if (cmdHistory[histPos]) input.value = cmdHistory[histPos];
                e.preventDefault();
            }
            if (e.key === 'ArrowDown') {
                if (histPos > 0) histPos--;
                input.value = histPos >= 0 ? (cmdHistory[histPos] || '') : '';
                e.preventDefault();
            }
        });
    }
});

// Quick command shortcuts
function setCmd(cmd) {
    const input = document.getElementById('cmd-input');
    if (input) { input.value = cmd; input.focus(); }
}

// ─── Terminal rendering ─────────────────────────────────────────────────────
function appendOutput(agent, data) {
    const divider = `<span class="t-divider">────────────── ${esc(agent.hostname)} (${esc(agent.username)}) ──</span>`;
    appendRaw(divider);
    if (data.stdout) {
        data.stdout.split('\n').forEach(line => {
            if (line) appendRaw(`<span class="t-out">${esc(line)}</span>`);
        });
    }
    if (data.stderr) {
        data.stderr.split('\n').forEach(line => {
            if (line) appendRaw(`<span class="t-err">⚠ ${esc(line)}</span>`);
        });
    }
    if (data.async) {
        appendRaw(`<span class="t-async">⚡ ${t('asyncBadge')} — launched in background</span>`);
    } else {
        appendRaw(`<span class="t-sys">${t('exitCode')}: ${data.exitCode ?? '?'}</span>`);
    }
    appendRaw('');
}

function addSysLine(msg, type = 'sys') {
    appendRaw(`<span class="t-${type}"># ${esc(msg)}</span>`);
}

function appendRaw(html) {
    const term = document.getElementById('terminal');
    if (!term) return;
    const line = document.createElement('span');
    line.className = 't-line';
    line.innerHTML = html + '\n';
    term.appendChild(line);
    term.scrollTop = term.scrollHeight;
}

function clearTerminal() {
    const term = document.getElementById('terminal');
    if (term) { term.innerHTML = ''; addSysLine('Terminal cleared'); }
}

// ─── Escape HTML ────────────────────────────────────────────────────────────
function esc(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
