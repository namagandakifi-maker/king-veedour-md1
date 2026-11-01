/**
 * King Veedour MD - WhatsApp Core
 *
 * Real Baileys connection. No invented pairing codes, no fake statuses.
 * Everything this module reports (connection.state, lastError, etc.) comes
 * directly from Baileys' own connection.update events.
 */
const path = require('path');
const fs = require('fs');
const pino = require('pino');
const {
  default: makeWASocket,
  DisconnectReason,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
} = require('@whiskeysockets/baileys');

const logger = require('../utils/logger');
const { getSetting } = require('../db/database');
const { dispatchIncomingMessage } = require('../commands/registry');
const { runAutoFeaturesOnMessage, runGroupParticipantsUpdate } = require('../automation/engine');

const SESSION_DIR = path.join(__dirname, '..', '..', 'sessions');
if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });

// In-memory connection state. This is a live mirror of what Baileys reports,
// not a value the dashboard invents on its own.
const state = {
  status: 'DISCONNECTED', // CONNECTING | PAIRING_REQUIRED | CONNECTED | DISCONNECTED | LOGGED_OUT | ERROR
  pairingCode: null,
  pairingRequestedFor: null, // phone number a pairing code was requested for
  pairingRequestedAt: null,
  connectedNumber: null,
  lastConnectedAt: null,
  lastDisconnectedAt: null,
  lastError: null,
  qr: null, // retained in case operator wants QR fallback; not primary
};

let sock = null;
let currentAuthState = null; // the useMultiFileAuthState() result, kept in module scope
let pairingInFlight = false;
let reconnectAttempts = 0;
const MAX_RECONNECT_DELAY_MS = 60_000;

function getState() {
  return { ...state };
}

function emitBaileysLogger() {
  // Baileys wants a pino-compatible logger; keep it quiet but route errors through our logger.
  return pino({ level: 'silent' });
}

async function startSocket({ onQR } = {}) {
  const { state: authState, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
  currentAuthState = authState;
  const { version } = await fetchLatestBaileysVersion();

  state.status = 'CONNECTING';
  logger.info('whatsapp', 'Starting WhatsApp socket', { version });

  sock = makeWASocket({
    version,
    auth: {
      creds: authState.creds,
      keys: makeCacheableSignalKeyStore(authState.keys, emitBaileysLogger()),
    },
    logger: emitBaileysLogger(),
    printQRInTerminal: false,
    browser: ['King Veedour MD', 'Chrome', '120.0.0'],
    syncFullHistory: false,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      state.qr = qr;
      if (state.status !== 'CONNECTED') state.status = 'PAIRING_REQUIRED';
      if (onQR) onQR(qr);
    }

    if (connection === 'open') {
      reconnectAttempts = 0;
      state.status = 'CONNECTED';
      state.pairingCode = null;
      state.qr = null;
      state.connectedNumber = sock.user?.id?.split(':')[0]?.split('@')[0] || state.pairingRequestedFor;
      state.lastConnectedAt = new Date().toISOString();
      state.lastError = null;
      logger.info('whatsapp', `WhatsApp connected as ${state.connectedNumber}`);
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const reason = DisconnectReason[statusCode] || statusCode || 'unknown';
      state.lastDisconnectedAt = new Date().toISOString();
      state.lastError = lastDisconnect?.error?.message || String(reason);

      logger.warn('whatsapp', `WhatsApp connection closed: ${reason}`, { statusCode });

      if (statusCode === DisconnectReason.loggedOut) {
        state.status = 'LOGGED_OUT';
        state.connectedNumber = null;
        // Wipe local session so a fresh pairing can happen cleanly.
        try {
          fs.rmSync(SESSION_DIR, { recursive: true, force: true });
          fs.mkdirSync(SESSION_DIR, { recursive: true });
        } catch (e) {
          logger.error('whatsapp', 'Failed to clear session after logout', { error: e.message });
        }
        logger.info('whatsapp', 'Session cleared after logout. Ready for new pairing.');
      } else {
        state.status = 'DISCONNECTED';
        scheduleReconnect();
      }
    }
  });

  sock.ev.on('messages.upsert', async (m) => {
    try {
      const msg = m.messages?.[0];
      if (!msg || !msg.message) return;
      if (msg.key.fromMe) return; // don't process our own messages as commands
      await runAutoFeaturesOnMessage(sock, msg);
      await dispatchIncomingMessage(sock, msg);
    } catch (e) {
      logger.error('whatsapp', 'Error handling incoming message', { error: e.message });
    }
  });

  sock.ev.on('group-participants.update', async (event) => {
    try {
      await runGroupParticipantsUpdate(sock, event);
    } catch (e) {
      logger.error('whatsapp', 'Error handling group participants update', { error: e.message });
    }
  });

  return sock;
}

function scheduleReconnect() {
  const delay = Math.min(1000 * 2 ** reconnectAttempts, MAX_RECONNECT_DELAY_MS);
  reconnectAttempts += 1;
  logger.info('whatsapp', `Reconnecting in ${delay}ms (attempt ${reconnectAttempts})`);
  setTimeout(() => {
    startSocket().catch((e) => {
      state.status = 'ERROR';
      state.lastError = e.message;
      logger.error('whatsapp', 'Reconnect attempt failed', { error: e.message });
      scheduleReconnect();
    });
  }, delay);
}

/**
 * Request a REAL pairing code from Baileys for the given phone number.
 * Returns the exact string Baileys returns -- never fabricated.
 */
async function requestPairingCode(phoneNumber) {
  if (pairingInFlight) {
    throw new Error('A pairing request is already in progress. Please wait for it to finish or fail.');
  }
  const cleaned = String(phoneNumber).replace(/[^0-9]/g, '');
  if (cleaned.length < 8) {
    throw new Error('Invalid phone number. Include country code, digits only (e.g. 2348012345678).');
  }

  pairingInFlight = true;
  try {
    if (!sock || state.status === 'LOGGED_OUT' || state.status === 'ERROR') {
      await startSocket();
      // Give the socket a brief moment to initialize before requesting a code.
      await new Promise((r) => setTimeout(r, 1500));
    }

    if (currentAuthState?.creds?.registered) {
      throw new Error('WhatsApp is already paired. Log out first to pair a different number.');
    }

    state.pairingRequestedFor = cleaned;
    state.pairingRequestedAt = new Date().toISOString();
    logger.info('pairing', `Pairing requested for ${cleaned}`);

    const code = await sock.requestPairingCode(cleaned);
    state.pairingCode = code;
    state.status = 'PAIRING_REQUIRED';
    logger.info('pairing', `Pairing code generated for ${cleaned}`, { code });
    return code;
  } catch (e) {
    logger.error('pairing', `Pairing failed for ${cleaned}: ${e.message}`);
    throw e;
  } finally {
    pairingInFlight = false;
  }
}

async function logout() {
  if (!sock) throw new Error('No active WhatsApp session.');
  await sock.logout();
  state.status = 'LOGGED_OUT';
  state.connectedNumber = null;
  logger.info('whatsapp', 'Logged out by owner request');
}

async function restart() {
  logger.info('whatsapp', 'Restart requested');
  try {
    if (sock) sock.end(undefined);
  } catch (_) {}
  reconnectAttempts = 0;
  await startSocket();
}

function getSocket() {
  return sock;
}

module.exports = {
  startSocket,
  requestPairingCode,
  getState,
  logout,
  restart,
  getSocket,
};
