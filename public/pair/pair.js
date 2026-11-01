const API = '/api';
const { startAuthentication } = SimpleWebAuthnBrowser;

const statusPill = document.getElementById('status-pill');
const signinBlock = document.getElementById('signin-block');
const pairBlock = document.getElementById('pair-block');
const connectedBlock = document.getElementById('connected-block');
const codeBlock = document.getElementById('code-block');
const codeDisplay = document.getElementById('code-display');
const errorEl = document.getElementById('error');

const STATUS_CLASS = {
  CONNECTED: 'online', CONNECTING: 'warn', PAIRING_REQUIRED: 'warn',
  DISCONNECTED: 'offline', LOGGED_OUT: 'offline', ERROR: 'offline',
};

async function refreshStatus() {
  try {
    const res = await fetch(`${API}/pairing/status`);
    const s = await res.json();
    statusPill.className = `status-pill ${STATUS_CLASS[s.status] || 'offline'}`;
    statusPill.innerHTML = `<span class="dot"></span> ${s.status}`;

    if (s.status === 'CONNECTED') {
      connectedBlock.classList.remove('hidden');
      pairBlock.classList.add('hidden');
      signinBlock.classList.add('hidden');
      document.getElementById('connected-number').textContent = s.connectedNumber ? `+${s.connectedNumber}` : '';
    } else if (s.pairingCode && s.status === 'PAIRING_REQUIRED') {
      codeBlock.classList.remove('hidden');
      codeDisplay.textContent = s.pairingCode;
    }
  } catch (_) {}
  setTimeout(refreshStatus, 3000);
}

async function checkAuth() {
  const res = await fetch(`${API}/auth/status`, { credentials: 'include' });
  const data = await res.json();
  if (data.authenticated) {
    signinBlock.classList.add('hidden');
    pairBlock.classList.remove('hidden');
  } else if (!data.setupComplete) {
    signinBlock.innerHTML = `<p style="color:var(--text-dim); font-size:13px;">No owner device set up yet. <a href="/">Go to the dashboard</a> to complete first-time setup, then come back here to pair.</p>`;
  } else {
    signinBlock.classList.remove('hidden');
  }
}

document.getElementById('signin-btn').addEventListener('click', async () => {
  errorEl.textContent = '';
  try {
    const begin = await fetch(`${API}/auth/login/begin`, { method: 'POST', credentials: 'include' }).then((r) => r.json());
    if (begin.error) throw new Error(begin.error);
    const authResp = await startAuthentication({ optionsJSON: begin.options });
    const finish = await fetch(`${API}/auth/login/finish`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId: begin.challengeId, response: authResp }),
    }).then((r) => r.json());
    if (finish.error) throw new Error(finish.error);
    signinBlock.classList.add('hidden');
    pairBlock.classList.remove('hidden');
  } catch (e) {
    errorEl.textContent = e.message;
  }
});

document.getElementById('generate-btn').addEventListener('click', async () => {
  errorEl.textContent = '';
  const phone = document.getElementById('phone').value.trim();
  if (!phone) { errorEl.textContent = 'Enter a phone number.'; return; }
  try {
    const res = await fetch(`${API}/pairing/request`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber: phone }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    codeBlock.classList.remove('hidden');
    codeDisplay.textContent = data.code;
  } catch (e) {
    errorEl.textContent = e.message;
  }
});

checkAuth();
refreshStatus();
