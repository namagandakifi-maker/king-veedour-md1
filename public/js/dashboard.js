// King Veedour MD — Dashboard frontend logic. All data is fetched live from the backend API.

async function api(path, options = {}) {
  const res = await fetch('/api' + path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...options });
  if (res.status === 401) { window.location.href = '/login.html'; return null; }
  return res;
}

function logout() {
  api('/auth/logout', { method: 'POST' }).then(() => window.location.href = '/login.html');
}

// --- Navigation ---
document.querySelectorAll('.nav-item[data-section]').forEach((el) => {
  el.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
    el.classList.add('active');
    document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
    document.getElementById('section-' + el.dataset.section).classList.add('active');
    loadSection(el.dataset.section);
  });
});

function loadSection(name) {
  if (name === 'overview') loadOverview();
  if (name === 'whatsapp') loadOverview();
  if (name === 'commands') loadCommands();
  if (name === 'autofeatures') loadAutoFeatures();
  if (name === 'settings') loadSettings();
  if (name === 'apis') loadApis();
  if (name === 'security') loadOverview();
  if (name === 'logs') loadLogs();
  if (name === 'server') loadServerStatus();
}

function fmtUptime(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

const statusMap = {
  connecting: ['warn', '🟡 Connecting'],
  pairing_required: ['warn', '🟡 Pairing Required'],
  connected: ['online', '🟢 Connected'],
  disconnected: ['offline', '🔴 Disconnected'],
  logged_out: ['offline', '🔴 Logged Out'],
  error: ['offline', '🔴 Error']
};

async function loadOverview() {
  const res = await api('/dashboard/overview');
  if (!res) return;
  const d = await res.json();
  const [cls, label] = statusMap[d.whatsappStatus] || ['warn', d.whatsappStatus];
  document.getElementById('ov-whatsapp-badge').className = 'badge ' + cls;
  document.getElementById('ov-whatsapp-badge').textContent = label;
  const waBadge = document.getElementById('wa-status-badge');
  if (waBadge) { waBadge.className = 'badge ' + cls; waBadge.textContent = label; }

  const stats = [
    ['Bot Status', d.botStatus === 'online' ? '🟢 Online' : '🔴 Offline'],
    ['Commands', `${d.enabledCommands}/${d.commandCount} enabled`],
    ['Uptime (WhatsApp)', fmtUptime(d.uptimeMs)],
    ['Server Uptime', fmtUptime(d.serverUptimeSec * 1000)],
    ['CPU Usage', d.cpuUsagePercent + '%'],
    ['RAM Usage', `${d.ramUsageMB} / ${d.totalRamMB} MB`],
    ['Node.js', d.nodeVersion],
    ['Commands Executed', d.commandsExecuted],
    ['Messages Seen', d.messagesSeen],
    ['Last Connection', d.lastConnection ? new Date(d.lastConnection).toLocaleString() : 'Never'],
    ['Last Error', d.lastError || 'None']
  ];
  document.getElementById('ov-stats').innerHTML = stats.map(([label, val]) =>
    `<div class="card"><div class="stat-label">${label}</div><div class="stat-value" style="font-size:18px;">${val}</div></div>`
  ).join('');

  document.getElementById('ov-activity').innerHTML = d.recentActivity.map((l) =>
    `<div class="log-row"><span class="log-type">${l.type}</span><br/>${l.message}<br/><small style="color:var(--text-dim)">${new Date(l.ts).toLocaleString()}</small></div>`
  ).join('') || '<p style="color:var(--text-dim)">No activity yet</p>';
}

async function loadCommands() {
  const search = document.getElementById('cmd-search')?.value || '';
  const res = await api('/commands?search=' + encodeURIComponent(search));
  if (!res) return;
  const data = await res.json();
  document.querySelector('.topbar h2').scrollIntoView;
  const tbody = document.getElementById('cmd-table-body');
  tbody.innerHTML = data.commands.map((c) => `
    <tr>
      <td>.${c.name}${c.aliases.length ? ` <small style="color:var(--text-dim)">(${c.aliases.join(', ')})</small>` : ''}</td>
      <td>${c.category}</td>
      <td>${c.permission}</td>
      <td>${c.cooldown}s</td>
      <td><span class="badge ${c.enabled ? 'online' : 'offline'}">${c.enabled ? 'Enabled' : 'Disabled'}</span></td>
      <td><button class="ghost" onclick="toggleCommand('${c.name}', ${!c.enabled})">${c.enabled ? 'Disable' : 'Enable'}</button></td>
    </tr>
  `).join('');
}

async function toggleCommand(name, enabled) {
  await api(`/commands/${name}`, { method: 'PATCH', body: JSON.stringify({ enabled }) });
  loadCommands();
}

async function addCommand() {
  const name = document.getElementById('new-cmd-name').value.trim();
  const description = document.getElementById('new-cmd-desc').value.trim();
  const category = document.getElementById('new-cmd-category').value.trim() || 'custom';
  const responseText = document.getElementById('new-cmd-response').value.trim();
  if (!name) return alert('Command name is required');
  const res = await api('/commands', { method: 'POST', body: JSON.stringify({ name, description, category, responseText }) });
  const data = await res.json();
  if (!res.ok) return alert(data.error);
  document.getElementById('new-cmd-name').value = '';
  document.getElementById('new-cmd-desc').value = '';
  document.getElementById('new-cmd-response').value = '';
  loadCommands();
}

const AUTO_FEATURES = [
  ['autoReply', 'Auto Reply'],
  ['autoReact', 'Auto React'],
  ['autoTyping', 'Auto Typing'],
  ['autoRead', 'Auto Read'],
  ['welcomeEnabled', 'Welcome Messages'],
  ['goodbyeEnabled', 'Goodbye Messages'],
  ['antilink', 'Anti-Link'],
  ['antispam', 'Anti-Spam']
];

async function loadAutoFeatures() {
  const res = await api('/settings');
  if (!res) return;
  const s = await res.json();
  document.getElementById('auto-features-grid').innerHTML = AUTO_FEATURES.map(([key, label]) => `
    <div class="card">
      <div class="toggle" onclick="toggleFeature('${key}', ${!s[key]})">
        <div class="switch ${s[key] ? 'on' : ''}"></div>
        <span>${label}</span>
      </div>
    </div>
  `).join('');
}

async function toggleFeature(key, value) {
  await api('/settings', { method: 'PATCH', body: JSON.stringify({ [key]: value }) });
  loadAutoFeatures();
}

const SETTINGS_FIELDS = [
  ['botName', 'Bot Name', 'text'],
  ['ownerName', 'Owner Name', 'text'],
  ['ownerNumber', 'Owner Number', 'text'],
  ['prefix', 'Prefix', 'text'],
  ['language', 'Language', 'select', ['en', 'ha']],
  ['timezone', 'Timezone', 'text'],
  ['statusText', 'Status Text', 'text'],
  ['welcomeMessage', 'Welcome Message', 'text'],
  ['goodbyeMessage', 'Goodbye Message', 'text'],
  ['mode', 'Mode', 'select', ['public', 'private']]
];

async function loadSettings() {
  const res = await api('/settings');
  if (!res) return;
  const s = await res.json();
  if (s.botPicture) document.getElementById('pic-preview').innerHTML = `<img src="${s.botPicture}" style="max-width:120px;border-radius:8px;" />`;
  const form = document.getElementById('settings-form');
  form.innerHTML = SETTINGS_FIELDS.map(([key, label, type, options]) => {
    if (type === 'select') {
      return `<label>${label}<br/><select name="${key}">${options.map((o) => `<option value="${o}" ${s[key] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
    }
    return `<label>${label}<br/><input name="${key}" value="${(s[key] || '').toString().replace(/"/g, '&quot;')}" /></label>`;
  }).join('');
}

async function saveSettings() {
  const form = document.getElementById('settings-form');
  const data = {};
  SETTINGS_FIELDS.forEach(([key]) => { data[key] = form.elements[key].value; });
  await api('/settings', { method: 'PATCH', body: JSON.stringify(data) });
  alert('Settings saved');
}

async function uploadPicture() {
  const fileInput = document.getElementById('pic-upload');
  if (!fileInput.files[0]) return alert('Choose an image first');
  const formData = new FormData();
  formData.append('picture', fileInput.files[0]);
  const res = await fetch('/api/settings/picture', { method: 'POST', credentials: 'include', body: formData });
  if (res.status === 401) return window.location.href = '/login.html';
  if (!res.ok) return alert('Upload failed');
  alert('Bot picture updated');
  loadSettings();
}

async function loadApis() {
  const res = await api('/apis');
  if (!res) return;
  const data = await res.json();
  document.getElementById('apis-list').innerHTML = Object.entries(data).map(([id, cfg]) => `
    <div class="card" style="margin-bottom:14px;">
      <h3>${cfg.name} <span class="badge ${cfg.enabled ? 'online' : 'offline'}">${cfg.enabled ? 'Configured' : 'Not configured'}</span></h3>
      <div class="grid" style="grid-template-columns: repeat(auto-fit,minmax(200px,1fr));">
        <label>Endpoint<br/><input id="api-endpoint-${id}" value="${cfg.endpoint || ''}" /></label>
        <label>API Key<br/><input id="api-key-${id}" placeholder="${cfg.apiKey || 'Enter key'}" /></label>
      </div>
      <button class="primary" style="margin-top:10px;" onclick="saveApi('${id}')">Save</button>
    </div>
  `).join('');
}

async function saveApi(id) {
  const endpoint = document.getElementById(`api-endpoint-${id}`).value;
  const apiKey = document.getElementById(`api-key-${id}`).value;
  await api(`/apis/${id}`, { method: 'PATCH', body: JSON.stringify({ endpoint, apiKey }) });
  alert('API settings saved');
  loadApis();
}

async function loadLogs() {
  const search = document.getElementById('log-search')?.value || '';
  const res = await api('/logs?search=' + encodeURIComponent(search));
  if (!res) return;
  const logs = await res.json();
  document.getElementById('logs-container').innerHTML = logs.map((l) =>
    `<div class="log-row"><span class="log-type">${l.type}</span> — ${l.message}<br/><small style="color:var(--text-dim)">${new Date(l.ts).toLocaleString()}</small></div>`
  ).join('') || '<p style="color:var(--text-dim)">No logs yet</p>';
}

async function loadServerStatus() {
  const res = await api('/server/status');
  if (!res) return;
  const d = await res.json();
  const stats = [
    ['Node.js', d.nodeVersion],
    ['Platform', `${d.platform} ${d.arch}`],
    ['CPU Cores', d.cpuCount],
    ['RAM', `${d.freeRamMB} MB free / ${d.totalRamMB} MB total`],
    ['Process RAM', d.processRamMB + ' MB'],
    ['Server Uptime', fmtUptime(d.serverUptimeSec * 1000)],
    ['Process Uptime', fmtUptime(d.processUptimeSec * 1000)],
    ['WhatsApp Status', d.whatsappStatus]
  ];
  document.getElementById('server-stats').innerHTML = stats.map(([label, val]) =>
    `<div class="card"><div class="stat-label">${label}</div><div class="stat-value" style="font-size:18px;">${val}</div></div>`
  ).join('');
}

async function restartServer() {
  if (!confirm('Restart the server process now?')) return;
  await api('/server/restart', { method: 'POST' });
  alert('Restart triggered. The page will reconnect once the process is back up.');
}

async function downloadBackup() {
  const res = await api('/backup/create');
  if (!res) return;
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `king-veedour-md-backup-${Date.now()}.json`;
  a.click();
}

async function restoreBackup() {
  const fileInput = document.getElementById('restore-file');
  if (!fileInput.files[0]) return alert('Choose a backup file first');
  const text = await fileInput.files[0].text();
  try {
    const json = JSON.parse(text);
    await api('/backup/restore', { method: 'POST', body: JSON.stringify(json) });
    alert('Backup restored');
  } catch {
    alert('Invalid backup file');
  }
}

async function logoutWA() {
  if (!confirm('Log out the WhatsApp session? You will need to re-pair.')) return;
  await api('/pairing/logout', { method: 'POST' });
  loadOverview();
}

// initial load
loadOverview();
setInterval(() => { if (document.getElementById('section-overview').classList.contains('active')) loadOverview(); }, 10000);
