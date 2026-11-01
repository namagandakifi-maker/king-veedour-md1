/* King Veedour MD — Dashboard frontend. Vanilla JS, no build step.
 * Everything here calls the real backend API; nothing is mocked. */

const API = '/api';
const { startRegistration, startAuthentication } = SimpleWebAuthnBrowser;

const SECTIONS = [
  { id: 'overview', label: '📊 Dashboard' },
  { id: 'whatsapp', label: '💬 WhatsApp' },
  { id: 'pairing', label: '🔗 Web Pairing' },
  { id: 'commands', label: '⚙️ Commands' },
  { id: 'autofeatures', label: '🤖 Auto Features' },
  { id: 'groups', label: '👥 Groups' },
  { id: 'ai', label: '🧠 AI' },
  { id: 'apis', label: '🔌 API Manager' },
  { id: 'logs', label: '📜 Logs' },
  { id: 'server', label: '🖥️ Server' },
  { id: 'diagnostics', label: '🩺 Diagnostics' },
  { id: 'backup', label: '💾 Backup / Restore' },
  { id: 'security', label: '🔐 Security' },
  { id: 'settings', label: '🛠️ Settings' },
  { id: 'about', label: 'ℹ️ About' },
];

let currentSection = 'overview';

async function api(path, opts = {}) {
  const res = await fetch(API + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (res.status === 401) { showAuthScreen(); throw new Error('Not authenticated'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---------------------------------------------------------------------------
// AUTH
// ---------------------------------------------------------------------------
async function checkAuth() {
  const res = await fetch(API + '/auth/status', { credentials: 'include' });
  const data = await res.json();
  if (data.authenticated) {
    showApp();
  } else {
    showAuthScreen(data.setupComplete);
  }
}

function showAuthScreen(setupComplete) {
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
  const msg = document.getElementById('auth-message');
  const setupBlock = document.getElementById('setup-block');
  const loginBlock = document.getElementById('login-block');
  if (setupComplete) {
    msg.textContent = 'Sign in with your registered passkey.';
    setupBlock.classList.add('hidden');
    loginBlock.classList.remove('hidden');
  } else {
    msg.textContent = 'No owner device registered yet. Paste the setup token shown in your server console to register the first passkey.';
    setupBlock.classList.remove('hidden');
    loginBlock.classList.add('hidden');
  }
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');
  renderNav();
  loadSection(currentSection);
  pollStatus();
}

document.getElementById('setup-btn').addEventListener('click', async () => {
  const errEl = document.getElementById('auth-error');
  errEl.textContent = '';
  try {
    const setupToken = document.getElementById('setup-token').value.trim();
    const deviceName = document.getElementById('setup-device-name').value.trim() || 'Owner device';
    if (!setupToken) throw new Error('Paste the setup token from the server console.');

    const begin = await fetch(API + '/auth/setup/begin', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ setupToken }),
    }).then((r) => r.json());
    if (begin.error) throw new Error(begin.error);

    const attResp = await startRegistration({ optionsJSON: begin.options });

    const finish = await fetch(API + '/auth/setup/finish', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId: begin.challengeId, response: attResp, deviceName, setupToken }),
    }).then((r) => r.json());
    if (finish.error) throw new Error(finish.error);

    // Immediately sign in after registering.
    await doLogin();
  } catch (e) {
    errEl.textContent = e.message;
  }
});

document.getElementById('login-btn').addEventListener('click', doLogin);

async function doLogin() {
  const errEl = document.getElementById('auth-error');
  errEl.textContent = '';
  try {
    const begin = await fetch(API + '/auth/login/begin', { method: 'POST', credentials: 'include' }).then((r) => r.json());
    if (begin.error) throw new Error(begin.error);

    const authResp = await startAuthentication({ optionsJSON: begin.options });

    const finish = await fetch(API + '/auth/login/finish', {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId: begin.challengeId, response: authResp }),
    }).then((r) => r.json());
    if (finish.error) throw new Error(finish.error);

    showApp();
  } catch (e) {
    errEl.textContent = e.message;
  }
}

document.getElementById('logout-btn').addEventListener('click', async () => {
  await fetch(API + '/auth/logout', { method: 'POST', credentials: 'include' });
  location.reload();
});

// ---------------------------------------------------------------------------
// NAV
// ---------------------------------------------------------------------------
function renderNav() {
  const nav = document.getElementById('nav');
  nav.innerHTML = '';
  for (const s of SECTIONS) {
    const a = document.createElement('a');
    a.textContent = s.label;
    a.dataset.section = s.id;
    if (s.id === currentSection) a.classList.add('active');
    a.addEventListener('click', () => {
      currentSection = s.id;
      document.querySelectorAll('#nav a').forEach((el) => el.classList.remove('active'));
      a.classList.add('active');
      document.getElementById('page-title').textContent = s.label.replace(/^[^\s]+\s/, '');
      loadSection(s.id);
    });
    nav.appendChild(a);
  }
}

const content = () => document.getElementById('content');

async function loadSection(id) {
  content().innerHTML = '<p style="color:var(--text-dim)">Loading...</p>';
  try {
    if (id === 'overview') return renderOverview();
    if (id === 'whatsapp') return renderWhatsApp();
    if (id === 'pairing') return renderPairingAdmin();
    if (id === 'commands') return renderCommands();
    if (id === 'autofeatures') return renderAutoFeatures();
    if (id === 'groups') return renderGroups();
    if (id === 'ai') return renderAI();
    if (id === 'apis') return renderApis();
    if (id === 'logs') return renderLogs();
    if (id === 'server') return renderServer();
    if (id === 'diagnostics') return renderDiagnostics();
    if (id === 'backup') return renderBackup();
    if (id === 'security') return renderSecurity();
    if (id === 'settings') return renderSettings();
    if (id === 'about') return renderAbout();
  } catch (e) {
    content().innerHTML = `<p style="color:var(--red)">Error: ${e.message}</p>`;
  }
}

function fmtMs(ms) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return `${d}d ${h}h ${m}m`;
}
function fmtBytes(b) {
  if (!b) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (b >= 1024 && i < units.length - 1) { b /= 1024; i++; }
  return `${b.toFixed(1)} ${units[i]}`;
}

// ---------------------------------------------------------------------------
// OVERVIEW
// ---------------------------------------------------------------------------
async function renderOverview() {
  const d = await api('/overview');
  content().innerHTML = `
    <div class="grid cols-4" style="margin-bottom:16px;">
      <div class="card"><h3>WhatsApp Status</h3><div class="stat-value">${d.whatsapp.status}</div><div class="stat-label">${d.whatsapp.connectedNumber || 'Not connected'}</div></div>
      <div class="card"><h3>Commands</h3><div class="stat-value">${d.commandCount}</div><div class="stat-label">${d.enabledCount} enabled · ${d.disabledCount} disabled</div></div>
      <div class="card"><h3>Bot Uptime</h3><div class="stat-value">${fmtMs(d.uptimeMs)}</div><div class="stat-label">Server: ${fmtMs(d.serverUptimeMs)}</div></div>
      <div class="card"><h3>Memory</h3><div class="stat-value">${fmtBytes(d.memory.usedBytes)}</div><div class="stat-label">of ${fmtBytes(d.memory.totalBytes)}</div></div>
    </div>
    <div class="grid cols-2">
      <div class="card">
        <h3>Bot Info</h3>
        <table>
          <tr><td>Name</td><td>${d.botName}</td></tr>
          <tr><td>Owner</td><td>${d.owner}</td></tr>
          <tr><td>Owner Number</td><td>${d.ownerNumber || '(not set)'}</td></tr>
          <tr><td>Version</td><td>${d.botVersion}</td></tr>
          <tr><td>Node.js</td><td>${d.nodeVersion}</td></tr>
          <tr><td>Platform</td><td>${d.platform}</td></tr>
        </table>
      </div>
      <div class="card">
        <h3>Recent Activity</h3>
        ${d.recentActivity.map((l) => `<div class="log-line ${l.level}">[${l.category}] ${l.message}</div>`).join('') || '<p style="color:var(--text-dim)">No activity yet.</p>'}
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// WHATSAPP
// ---------------------------------------------------------------------------
async function renderWhatsApp() {
  const s = await api('/pairing/status');
  content().innerHTML = `
    <div class="card">
      <h3>Connection</h3>
      <table>
        <tr><td>Status</td><td>${statusBadge(s.status)}</td></tr>
        <tr><td>Connected Number</td><td>${s.connectedNumber || '—'}</td></tr>
        <tr><td>Last Connected</td><td>${s.lastConnectedAt || '—'}</td></tr>
        <tr><td>Last Disconnected</td><td>${s.lastDisconnectedAt || '—'}</td></tr>
        <tr><td>Last Error</td><td>${s.lastError || '—'}</td></tr>
      </table>
      <div style="margin-top:14px; display:flex; gap:10px;">
        <button id="wa-reconnect">Reconnect</button>
        <button class="danger" id="wa-logout">Log out</button>
      </div>
    </div>
  `;
  document.getElementById('wa-reconnect').onclick = async () => { await api('/server/restart-bot', { method: 'POST' }); renderWhatsApp(); };
  document.getElementById('wa-logout').onclick = async () => {
    if (!confirm('Log out of WhatsApp? You will need to pair again.')) return;
    await api('/pairing/logout', { method: 'POST' });
    renderWhatsApp();
  };
}

function statusBadge(status) {
  const map = { CONNECTED: 'green', CONNECTING: 'gold', PAIRING_REQUIRED: 'gold', DISCONNECTED: 'red', LOGGED_OUT: 'red', ERROR: 'red' };
  return `<span class="badge ${map[status] || 'gray'}">${status}</span>`;
}

// ---------------------------------------------------------------------------
// PAIRING (admin view - link to the public /pair page)
// ---------------------------------------------------------------------------
async function renderPairingAdmin() {
  content().innerHTML = `
    <div class="card">
      <h3>Web Pairing</h3>
      <p style="color:var(--text-dim)">Open the dedicated pairing page to link a WhatsApp number. It works from any phone browser.</p>
      <a class="btn" href="/pair" target="_blank" style="display:inline-block; margin-top:8px;">Open Pairing Page →</a>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// COMMANDS
// ---------------------------------------------------------------------------
async function renderCommands() {
  const commands = await api('/commands');
  content().innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h3 style="margin:0;">Commands (${commands.length})</h3>
        <button id="add-cmd-btn">+ Add Command</button>
      </div>
      <table>
        <thead><tr><th>Name</th><th>Category</th><th>Permission</th><th>Scope</th><th>Enabled</th><th></th></tr></thead>
        <tbody>
          ${commands.map((c) => `
            <tr>
              <td>.${c.name}</td>
              <td>${c.category}</td>
              <td>${c.permission}</td>
              <td>${c.scope}</td>
              <td><label class="toggle"><input type="checkbox" data-toggle="${c.id}" ${c.enabled ? 'checked' : ''}/><span class="slider"></span></label></td>
              <td>
                <button class="ghost" data-edit="${c.id}">Edit</button>
                ${c.is_builtin ? '' : `<button class="danger" data-del="${c.id}">Delete</button>`}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
  content().querySelectorAll('[data-toggle]').forEach((el) => {
    el.addEventListener('change', async () => { await api(`/commands/${el.dataset.toggle}/toggle`, { method: 'POST' }); });
  });
  content().querySelectorAll('[data-del]').forEach((el) => {
    el.addEventListener('click', async () => {
      if (!confirm('Delete this command?')) return;
      await api(`/commands/${el.dataset.del}`, { method: 'DELETE' });
      renderCommands();
    });
  });
  content().querySelectorAll('[data-edit]').forEach((el) => {
    el.addEventListener('click', () => openCommandModal(commands.find((c) => c.id == el.dataset.edit)));
  });
  document.getElementById('add-cmd-btn').onclick = () => openCommandModal(null);
}

async function openCommandModal(cmd) {
  const handlersData = await api('/commands/handlers');
  const isNew = !cmd;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <h3>${isNew ? 'Add Command' : 'Edit .' + cmd.name}</h3>
      <div class="form-row"><label>Name (no prefix)</label><input id="m-name" value="${cmd ? cmd.name : ''}" /></div>
      <div class="form-row"><label>Description</label><input id="m-desc" value="${cmd ? cmd.description : ''}" /></div>
      <div class="form-row"><label>Category</label><input id="m-cat" value="${cmd ? cmd.category : 'GENERAL'}" /></div>
      <div class="form-row"><label>Handler</label>
        <select id="m-handler">${handlersData.handlerKeys.map((h) => `<option ${cmd && cmd.handler_key === h ? 'selected' : ''}>${h}</option>`).join('')}</select>
      </div>
      <div class="form-row"><label>Permission</label>
        <select id="m-perm">
          ${['all', 'admin', 'owner'].map((p) => `<option ${cmd && cmd.permission === p ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </div>
      <div class="form-row"><label>Scope</label>
        <select id="m-scope">
          ${['both', 'group', 'private'].map((p) => `<option ${cmd && cmd.scope === p ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
      </div>
      <div class="form-row"><label>Cooldown (ms)</label><input id="m-cooldown" type="number" value="${cmd ? cmd.cooldown_ms : 0}" /></div>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button class="ghost" id="m-cancel">Cancel</button>
        <button id="m-save">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#m-cancel').onclick = () => modal.remove();
  modal.querySelector('#m-save').onclick = async () => {
    const payload = {
      name: modal.querySelector('#m-name').value,
      description: modal.querySelector('#m-desc').value,
      category: modal.querySelector('#m-cat').value,
      handler_key: modal.querySelector('#m-handler').value,
      permission: modal.querySelector('#m-perm').value,
      scope: modal.querySelector('#m-scope').value,
      cooldown_ms: parseInt(modal.querySelector('#m-cooldown').value, 10) || 0,
    };
    try {
      if (isNew) await api('/commands', { method: 'POST', body: JSON.stringify(payload) });
      else await api(`/commands/${cmd.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      modal.remove();
      renderCommands();
    } catch (e) {
      alert(e.message);
    }
  };
}

// ---------------------------------------------------------------------------
// AUTO FEATURES
// ---------------------------------------------------------------------------
const AUTO_FEATURE_DEFS = [
  { key: 'auto_reply', label: 'Auto Reply' },
  { key: 'auto_react', label: 'Auto React' },
  { key: 'auto_read', label: 'Auto Read' },
  { key: 'auto_typing', label: 'Auto Typing' },
];

async function renderAutoFeatures() {
  const existing = await api('/auto-features');
  const map = Object.fromEntries(existing.map((f) => [f.key, f]));
  content().innerHTML = `
    <div class="grid cols-2">
      ${AUTO_FEATURE_DEFS.map((f) => {
        const row = map[f.key];
        const enabled = row ? !!row.enabled : false;
        return `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0;">${f.label}</h3>
            <label class="toggle"><input type="checkbox" data-feature="${f.key}" ${enabled ? 'checked' : ''}/><span class="slider"></span></label>
          </div>
        </div>`;
      }).join('')}
    </div>
  `;
  content().querySelectorAll('[data-feature]').forEach((el) => {
    el.addEventListener('change', async () => {
      await api(`/auto-features/${el.dataset.feature}`, { method: 'PUT', body: JSON.stringify({ enabled: el.checked }) });
    });
  });
}

// ---------------------------------------------------------------------------
// GROUPS
// ---------------------------------------------------------------------------
async function renderGroups() {
  const data = await api('/groups');
  if (data.note) {
    content().innerHTML = `<div class="card"><p style="color:var(--text-dim)">${data.note}</p></div>`;
    return;
  }
  content().innerHTML = `
    <div class="card">
      <h3>Groups (${data.groups.length})</h3>
      <table>
        <thead><tr><th>Name</th><th>Members</th><th></th></tr></thead>
        <tbody>${data.groups.map((g) => `<tr><td>${g.subject}</td><td>${g.size}</td><td><button class="ghost" data-g="${g.id}">Configure</button></td></tr>`).join('')}</tbody>
      </table>
    </div>
  `;
  content().querySelectorAll('[data-g]').forEach((el) => {
    el.addEventListener('click', () => openGroupConfigModal(el.dataset.g));
  });
}

async function openGroupConfigModal(jid) {
  const cfg = await api(`/groups/${encodeURIComponent(jid)}/config`);
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal">
      <h3>Group Settings</h3>
      <div class="form-row"><label>Welcome message</label><input id="g-welcome-msg" value="${cfg.welcome_message || ''}" placeholder="Welcome, {user}!" /></div>
      <div class="form-row"><label><input type="checkbox" id="g-welcome" ${cfg.welcome_enabled ? 'checked' : ''}/> Welcome enabled</label></div>
      <div class="form-row"><label>Goodbye message</label><input id="g-goodbye-msg" value="${cfg.goodbye_message || ''}" placeholder="Goodbye, {user}." /></div>
      <div class="form-row"><label><input type="checkbox" id="g-goodbye" ${cfg.goodbye_enabled ? 'checked' : ''}/> Goodbye enabled</label></div>
      <div class="form-row"><label><input type="checkbox" id="g-antilink" ${cfg.antilink_enabled ? 'checked' : ''}/> Anti-link enabled</label></div>
      <div style="display:flex; gap:10px; justify-content:flex-end;">
        <button class="ghost" id="g-cancel">Cancel</button>
        <button id="g-save">Save</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.querySelector('#g-cancel').onclick = () => modal.remove();
  modal.querySelector('#g-save').onclick = async () => {
    await api(`/groups/${encodeURIComponent(jid)}/config`, {
      method: 'PUT',
      body: JSON.stringify({
        welcome_enabled: modal.querySelector('#g-welcome').checked,
        goodbye_enabled: modal.querySelector('#g-goodbye').checked,
        antilink_enabled: modal.querySelector('#g-antilink').checked,
        welcome_message: modal.querySelector('#g-welcome-msg').value,
        goodbye_message: modal.querySelector('#g-goodbye-msg').value,
      }),
    });
    modal.remove();
  };
}

// ---------------------------------------------------------------------------
// AI
// ---------------------------------------------------------------------------
async function renderAI() {
  const apis = await api('/apis');
  const ai = apis.find((a) => a.name === 'ai_primary') || {};
  content().innerHTML = `
    <div class="card">
      <h3>AI Provider</h3>
      <div class="form-row"><label><input type="checkbox" id="ai-enabled" ${ai.enabled ? 'checked' : ''}/> Enabled</label></div>
      <div class="form-row"><label>Provider name</label><input id="ai-provider" value="${ai.provider || ''}" placeholder="OpenAI, Gemini, ..." /></div>
      <div class="form-row"><label>API Endpoint</label><input id="ai-endpoint" value="${ai.endpoint || 'https://api.openai.com/v1/chat/completions'}" /></div>
      <div class="form-row"><label>Model</label><input id="ai-model" value="${ai.model || 'gpt-4o-mini'}" /></div>
      <div class="form-row"><label>API Key ${ai.api_key_encrypted ? '(already set — leave blank to keep)' : ''}</label><input id="ai-key" type="password" placeholder="sk-..." /></div>
      <div class="form-row"><label>System Prompt</label><textarea id="ai-system" rows="3">${ai.extra?.system_prompt || 'You are a helpful WhatsApp bot assistant.'}</textarea></div>
      <button id="ai-save">Save AI Settings</button>
      <button class="ghost" id="ai-test" style="margin-left:8px;">Test</button>
      <p id="ai-result" style="margin-top:8px; font-size:13px;"></p>
    </div>
  `;
  document.getElementById('ai-save').onclick = async () => {
    const key = document.getElementById('ai-key').value;
    await api('/apis/ai_primary', {
      method: 'PUT',
      body: JSON.stringify({
        type: 'ai',
        enabled: document.getElementById('ai-enabled').checked,
        provider: document.getElementById('ai-provider').value,
        endpoint: document.getElementById('ai-endpoint').value,
        model: document.getElementById('ai-model').value,
        api_key: key || undefined,
        extra: { system_prompt: document.getElementById('ai-system').value },
      }),
    });
    document.getElementById('ai-result').textContent = 'Saved.';
  };
  document.getElementById('ai-test').onclick = async () => {
    const resEl = document.getElementById('ai-result');
    resEl.textContent = 'Testing...';
    try {
      const r = await api('/apis/ai_primary/test', { method: 'POST' });
      resEl.textContent = `Status: ${r.status} ${r.ok ? '✅' : '⚠️'}`;
    } catch (e) {
      resEl.textContent = `Failed: ${e.message}`;
    }
  };
}

// ---------------------------------------------------------------------------
// API MANAGER
// ---------------------------------------------------------------------------
async function renderApis() {
  const apis = await api('/apis');
  content().innerHTML = `
    <div class="card">
      <h3>Configured APIs</h3>
      <table>
        <thead><tr><th>Name</th><th>Type</th><th>Enabled</th><th>Status</th><th></th></tr></thead>
        <tbody>${apis.map((a) => `
          <tr>
            <td>${a.name}</td><td>${a.type}</td>
            <td>${a.enabled ? '<span class="badge green">ON</span>' : '<span class="badge gray">OFF</span>'}</td>
            <td>${a.last_status}</td>
            <td><button class="ghost" data-test="${a.name}">Test</button></td>
          </tr>`).join('')}
        </tbody>
      </table>
      <p style="color:var(--text-dim); font-size:13px; margin-top:12px;">Configure "downloader" and "search" APIs the same way as AI, from the AI tab's pattern — add rows here once you have an API, via the AI tab for AI, or by PUT /api/apis/&lt;name&gt; for others.</p>
    </div>
  `;
  content().querySelectorAll('[data-test]').forEach((el) => {
    el.addEventListener('click', async () => {
      try {
        const r = await api(`/apis/${el.dataset.test}/test`, { method: 'POST' });
        alert(`Status: ${r.status}`);
      } catch (e) { alert(e.message); }
      renderApis();
    });
  });
}

// ---------------------------------------------------------------------------
// LOGS
// ---------------------------------------------------------------------------
async function renderLogs() {
  content().innerHTML = `
    <div class="card">
      <div style="display:flex; gap:10px; margin-bottom:12px;">
        <input id="log-search" placeholder="Search logs..." style="max-width:240px;" />
        <select id="log-level" style="max-width:140px;">
          <option value="">All levels</option><option value="info">Info</option><option value="warn">Warn</option><option value="error">Error</option>
        </select>
        <button id="log-refresh">Refresh</button>
      </div>
      <div id="log-list"></div>
    </div>
  `;
  const load = async () => {
    const search = document.getElementById('log-search').value;
    const level = document.getElementById('log-level').value;
    const logs = await api(`/logs?${new URLSearchParams({ search, level, limit: 150 })}`);
    document.getElementById('log-list').innerHTML = logs.map((l) =>
      `<div class="log-line ${l.level}">[${l.created_at}] [${l.category}] ${l.message}</div>`
    ).join('') || '<p style="color:var(--text-dim)">No logs.</p>';
  };
  document.getElementById('log-refresh').onclick = load;
  load();
}

// ---------------------------------------------------------------------------
// SERVER
// ---------------------------------------------------------------------------
async function renderServer() {
  const s = await api('/server/status');
  content().innerHTML = `
    <div class="grid cols-3">
      <div class="card"><h3>CPU</h3><div class="stat-value">${s.cpu.cores} cores</div><div class="stat-label">load: ${s.cpu.loadAvg.map((n) => n.toFixed(2)).join(', ')}</div></div>
      <div class="card"><h3>Memory</h3><div class="stat-value">${fmtBytes(s.memory.totalBytes - s.memory.freeBytes)}</div><div class="stat-label">of ${fmtBytes(s.memory.totalBytes)}</div></div>
      <div class="card"><h3>Process</h3><div class="stat-value">PID ${s.pid}</div><div class="stat-label">Node ${s.nodeVersion}</div></div>
    </div>
    <div class="card" style="margin-top:16px;">
      <h3>Controls</h3>
      <button id="restart-bot">Restart Bot</button>
      <p style="color:var(--text-dim); font-size:13px; margin-top:10px;">Process-level restart/stop is handled by your host's process manager (PM2 on a VPS, or the platform's restart button on Railway/Render) — this button restarts the WhatsApp connection inside the running process.</p>
    </div>
  `;
  document.getElementById('restart-bot').onclick = async () => { await api('/server/restart-bot', { method: 'POST' }); alert('Restart triggered.'); };
}

// ---------------------------------------------------------------------------
// DIAGNOSTICS
// ---------------------------------------------------------------------------
async function renderDiagnostics() {
  content().innerHTML = `
    <div class="card">
      <h3>Health Check</h3>
      <button id="run-health">Run Health Check</button>
      <div id="health-result" style="margin-top:12px;"></div>
    </div>
  `;
  document.getElementById('run-health').onclick = async () => {
    const r = await api('/diagnostics/health-check', { method: 'POST' });
    document.getElementById('health-result').innerHTML = Object.entries(r.checks).map(([k, v]) =>
      `<div>${k}: <span class="badge ${String(v).startsWith('ok') ? 'green' : 'red'}">${v}</span></div>`
    ).join('');
  };
}

// ---------------------------------------------------------------------------
// BACKUP
// ---------------------------------------------------------------------------
async function renderBackup() {
  const backups = await api('/backup/list');
  content().innerHTML = `
    <div class="card">
      <button id="create-backup">Create Backup</button>
      <table style="margin-top:14px;">
        <thead><tr><th>File</th><th>Size</th><th>Created</th><th></th></tr></thead>
        <tbody>${backups.map((b) => `
          <tr><td>${b.filename}</td><td>${fmtBytes(b.size_bytes)}</td><td>${b.created_at}</td>
          <td><a class="btn" href="${API}/backup/download/${b.filename}">Download</a>
          <button class="ghost" data-restore="${b.filename}">Restore</button></td></tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById('create-backup').onclick = async () => { await api('/backup/create', { method: 'POST' }); renderBackup(); };
  content().querySelectorAll('[data-restore]').forEach((el) => {
    el.addEventListener('click', async () => {
      if (!confirm('Restore this backup? This will overwrite current settings/commands.')) return;
      await api(`/backup/restore/${el.dataset.restore}`, { method: 'POST' });
      alert('Restored.');
    });
  });
}

// ---------------------------------------------------------------------------
// SECURITY
// ---------------------------------------------------------------------------
async function renderSecurity() {
  const { devices } = await api('/auth/devices');
  content().innerHTML = `
    <div class="card">
      <h3>Registered Owner Devices (Passkeys)</h3>
      <table>
        <thead><tr><th>Device</th><th>Registered</th><th>Last used</th><th></th></tr></thead>
        <tbody>${devices.map((d) => `<tr><td>${d.device_name}</td><td>${d.created_at}</td><td>${d.last_used_at || '—'}</td><td><button class="danger" data-rm="${d.id}">Remove</button></td></tr>`).join('')}</tbody>
      </table>
      <button id="add-device" style="margin-top:12px;">+ Add This Device</button>
    </div>
  `;
  content().querySelectorAll('[data-rm]').forEach((el) => {
    el.addEventListener('click', async () => {
      if (!confirm('Remove this device? It will no longer be able to sign in.')) return;
      await api(`/auth/devices/${el.dataset.rm}`, { method: 'DELETE' });
      renderSecurity();
    });
  });
  document.getElementById('add-device').onclick = async () => {
    try {
      const begin = await api('/auth/devices/begin', { method: 'POST' });
      const attResp = await startRegistration({ optionsJSON: begin.options });
      await api('/auth/devices/finish', { method: 'POST', body: JSON.stringify({ challengeId: begin.challengeId, response: attResp, deviceName: 'New device' }) });
      renderSecurity();
    } catch (e) { alert(e.message); }
  };
}

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
async function renderSettings() {
  const s = await api('/settings');
  content().innerHTML = `
    <div class="card">
      <h3>Bot Settings</h3>
      ${['bot_name', 'owner_name', 'owner_number', 'prefix', 'status_text'].map((k) => `
        <div class="form-row"><label>${k.replace(/_/g, ' ')}</label><input data-key="${k}" value="${s[k] || ''}" /></div>
      `).join('')}
      <button id="save-settings">Save</button>
      <p id="settings-result" style="font-size:13px; margin-top:8px;"></p>
    </div>
  `;
  document.getElementById('save-settings').onclick = async () => {
    const updates = {};
    content().querySelectorAll('[data-key]').forEach((el) => { updates[el.dataset.key] = el.value; });
    await api('/settings', { method: 'PUT', body: JSON.stringify(updates) });
    document.getElementById('settings-result').textContent = 'Saved.';
  };
}

// ---------------------------------------------------------------------------
// ABOUT
// ---------------------------------------------------------------------------
async function renderAbout() {
  content().innerHTML = `
    <div class="card">
      <h3>About</h3>
      <p>👑 King Veedour MD — a real, self-hosted WhatsApp bot with web pairing and this dashboard.</p>
      <p style="color:var(--text-dim)">Owner: Saeed M Lawal</p>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Live status polling (WhatsApp pill in top bar)
// ---------------------------------------------------------------------------
async function pollStatus() {
  try {
    const s = await api('/pairing/status');
    const pill = document.getElementById('wa-status');
    const map = { CONNECTED: 'online', CONNECTING: 'warn', PAIRING_REQUIRED: 'warn', DISCONNECTED: 'offline', LOGGED_OUT: 'offline', ERROR: 'offline' };
    pill.className = `status-pill ${map[s.status] || 'offline'}`;
    pill.innerHTML = `<span class="dot"></span> ${s.status}`;
  } catch (_) {}
  setTimeout(pollStatus, 5000);
}

checkAuth();
