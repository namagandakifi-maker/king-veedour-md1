/**
 * King Veedour MD - Database Layer
 * Persistent SQLite storage. Every write here survives process restarts
 * because it's backed by a real file on disk (data/bot.db), not memory.
 */
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'bot.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ---------------------------------------------------------------------------
// SCHEMA
// ---------------------------------------------------------------------------
db.exec(`
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS commands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  category TEXT DEFAULT 'GENERAL',
  aliases TEXT DEFAULT '[]',
  permission TEXT DEFAULT 'all',         -- all | admin | owner
  scope TEXT DEFAULT 'both',             -- both | group | private
  enabled INTEGER DEFAULT 1,
  cooldown_ms INTEGER DEFAULT 0,
  handler_key TEXT NOT NULL,             -- maps to a registered JS handler
  config TEXT DEFAULT '{}',              -- JSON blob, per-command extra config
  is_builtin INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS auto_features (
  key TEXT PRIMARY KEY,
  enabled INTEGER DEFAULT 0,
  config TEXT DEFAULT '{}',
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS api_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,             -- e.g. 'ai_primary', 'downloader', 'search'
  type TEXT NOT NULL,                    -- ai | downloader | search | image | other
  provider TEXT DEFAULT '',
  endpoint TEXT DEFAULT '',
  api_key_encrypted TEXT DEFAULT '',
  model TEXT DEFAULT '',
  extra TEXT DEFAULT '{}',
  enabled INTEGER DEFAULT 0,
  timeout_ms INTEGER DEFAULT 15000,
  last_status TEXT DEFAULT 'untested',
  last_error TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  level TEXT DEFAULT 'info',             -- info | warn | error
  category TEXT DEFAULT 'system',        -- system | whatsapp | command | api | db | pairing | settings
  message TEXT NOT NULL,
  meta TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS groups_config (
  jid TEXT PRIMARY KEY,
  welcome_enabled INTEGER DEFAULT 0,
  goodbye_enabled INTEGER DEFAULT 0,
  antilink_enabled INTEGER DEFAULT 0,
  antispam_enabled INTEGER DEFAULT 0,
  welcome_message TEXT DEFAULT '',
  goodbye_message TEXT DEFAULT '',
  config TEXT DEFAULT '{}',
  updated_at TEXT DEFAULT (datetime('now'))
);

-- WebAuthn/passkey-registered owner devices. No passwords anywhere.
CREATE TABLE IF NOT EXISTS owner_devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_name TEXT NOT NULL,
  credential_id TEXT UNIQUE NOT NULL,
  public_key TEXT NOT NULL,
  counter INTEGER DEFAULT 0,
  transports TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now')),
  last_used_at TEXT
);

-- Short-lived challenges for the WebAuthn ceremony (registration/login).
CREATE TABLE IF NOT EXISTS webauthn_challenges (
  id TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  type TEXT NOT NULL, -- 'registration' | 'authentication'
  created_at TEXT DEFAULT (datetime('now'))
);

-- Active signed-in owner sessions (device already passkey-verified).
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  owner_device_id INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  FOREIGN KEY (owner_device_id) REFERENCES owner_devices(id) ON DELETE CASCADE
);

-- One-time setup token so the very first owner device can be registered
-- securely (generated at boot, printed to server logs / console only --
-- never exposed over the network except by the person who controls the
-- server process).
CREATE TABLE IF NOT EXISTS setup_tokens (
  token TEXT PRIMARY KEY,
  used INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS backups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  size_bytes INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_logs_created ON logs(created_at);
CREATE INDEX IF NOT EXISTS idx_logs_category ON logs(category);
CREATE INDEX IF NOT EXISTS idx_commands_category ON commands(category);
`);

// ---------------------------------------------------------------------------
// Settings helpers (key/value, JSON-encoded)
// ---------------------------------------------------------------------------
const DEFAULT_SETTINGS = {
  bot_name: 'King Veedour MD',
  owner_name: 'Saeed M Lawal',
  owner_number: '',
  prefix: '.',
  language: 'en',
  timezone: 'Africa/Lagos',
  menu_style: 'default',
  bot_picture: '',
  status_text: 'King Veedour MD is online',
};

function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  if (!row) return fallback;
  try { return JSON.parse(row.value); } catch { return row.value; }
}

function setSetting(key, value) {
  const json = JSON.stringify(value);
  db.prepare(`
    INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `).run(key, json);
  return value;
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    try { out[row.key] = JSON.parse(row.value); } catch { out[row.key] = row.value; }
  }
  return out;
}

function initDefaultSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    const exists = db.prepare('SELECT 1 FROM settings WHERE key = ?').get(key);
    if (!exists) setSetting(key, value);
  }
}

// ---------------------------------------------------------------------------
// Logging helper
// ---------------------------------------------------------------------------
function addLog(level, category, message, meta = {}) {
  db.prepare(`
    INSERT INTO logs (level, category, message, meta) VALUES (?, ?, ?, ?)
  `).run(level, category, message, JSON.stringify(meta || {}));
}

function getLogs({ limit = 100, offset = 0, category = null, level = null, search = null } = {}) {
  let query = 'SELECT * FROM logs WHERE 1=1';
  const params = [];
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (level) { query += ' AND level = ?'; params.push(level); }
  if (search) { query += ' AND message LIKE ?'; params.push(`%${search}%`); }
  query += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  return db.prepare(query).all(...params);
}

module.exports = {
  db,
  getSetting,
  setSetting,
  getAllSettings,
  initDefaultSettings,
  addLog,
  getLogs,
  DEFAULT_SETTINGS,
};
