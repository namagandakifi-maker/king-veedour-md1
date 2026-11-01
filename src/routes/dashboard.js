const express = require('express');
const os = require('os');
const fs = require('fs');
const path = require('path');
const pkg = require('../../package.json');

const { getAllSettings, setSetting, getLogs, db } = require('../db/database');
const commandRegistry = require('../commands/registry');
const automation = require('../automation/engine');
const apiManager = require('../api/apiManager');
const whatsapp = require('../whatsapp/bot');
const logger = require('../utils/logger');

const router = express.Router();
const START_TIME = Date.now();

// ---------------------------------------------------------------------------
// OVERVIEW - all real, nothing hardcoded
// ---------------------------------------------------------------------------
router.get('/overview', (req, res) => {
  const settings = getAllSettings();
  const waState = whatsapp.getState();
  const commandCount = db.prepare('SELECT COUNT(*) as c FROM commands').get().c;
  const enabledCount = db.prepare('SELECT COUNT(*) as c FROM commands WHERE enabled = 1').get().c;
  const disabledCount = commandCount - enabledCount;
  const lastError = db.prepare("SELECT * FROM logs WHERE level = 'error' ORDER BY id DESC LIMIT 1").get();
  const recentActivity = db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 10').all();

  res.json({
    botName: settings.bot_name,
    owner: settings.owner_name,
    ownerNumber: settings.owner_number,
    botVersion: pkg.version,
    whatsapp: waState,
    commandCount,
    enabledCount,
    disabledCount,
    uptimeMs: Date.now() - START_TIME,
    serverUptimeMs: os.uptime() * 1000,
    cpu: {
      model: os.cpus()[0]?.model || 'unknown',
      cores: os.cpus().length,
      loadAvg: os.loadavg(),
    },
    memory: {
      totalBytes: os.totalmem(),
      freeBytes: os.freemem(),
      usedBytes: os.totalmem() - os.freemem(),
    },
    nodeVersion: process.version,
    platform: `${os.platform()} ${os.release()}`,
    lastError: lastError ? { message: lastError.message, at: lastError.created_at } : null,
    recentActivity,
  });
});

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
router.get('/settings', (req, res) => {
  res.json(getAllSettings());
});

router.put('/settings', (req, res) => {
  const updates = req.body || {};
  for (const [key, value] of Object.entries(updates)) {
    setSetting(key, value);
  }
  logger.info('settings', 'Settings updated', { keys: Object.keys(updates) });
  res.json(getAllSettings());
});

// ---------------------------------------------------------------------------
// COMMANDS
// ---------------------------------------------------------------------------
router.get('/commands', (req, res) => {
  const { category, search } = req.query;
  res.json(commandRegistry.listCommands({ category, search }));
});

router.get('/commands/handlers', (req, res) => {
  res.json({ handlerKeys: commandRegistry.getRegisteredHandlerKeys() });
});

router.post('/commands', (req, res) => {
  try {
    const cmd = commandRegistry.createCommand(req.body);
    res.json(cmd);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put('/commands/:id', (req, res) => {
  try {
    const cmd = commandRegistry.updateCommand(req.params.id, req.body);
    res.json(cmd);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete('/commands/:id', (req, res) => {
  try {
    commandRegistry.deleteCommand(req.params.id);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/commands/:id/toggle', (req, res) => {
  const cmd = commandRegistry.getCommand(req.params.id);
  if (!cmd) return res.status(404).json({ error: 'Not found' });
  commandRegistry.setEnabled(req.params.id, !cmd.enabled);
  res.json(commandRegistry.getCommand(req.params.id));
});

// ---------------------------------------------------------------------------
// AUTO FEATURES
// ---------------------------------------------------------------------------
router.get('/auto-features', (req, res) => {
  res.json(automation.listFeatures());
});

router.put('/auto-features/:key', (req, res) => {
  const { enabled, config } = req.body;
  automation.setFeature(req.params.key, !!enabled, config);
  logger.info('settings', `Auto-feature "${req.params.key}" set to ${enabled ? 'ON' : 'OFF'}`);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// GROUPS
// ---------------------------------------------------------------------------
router.get('/groups', async (req, res) => {
  const sock = whatsapp.getSocket();
  if (!sock || whatsapp.getState().status !== 'CONNECTED') {
    return res.json({ groups: [], note: 'WhatsApp not connected.' });
  }
  try {
    const groups = await sock.groupFetchAllParticipating();
    const list = Object.values(groups).map((g) => ({
      id: g.id,
      subject: g.subject,
      size: g.participants?.length || g.size || 0,
    }));
    res.json({ groups: list });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/groups/:jid/config', (req, res) => {
  const cfg = db.prepare('SELECT * FROM groups_config WHERE jid = ?').get(req.params.jid);
  res.json(cfg || { jid: req.params.jid, welcome_enabled: 0, goodbye_enabled: 0, antilink_enabled: 0, antispam_enabled: 0 });
});

router.put('/groups/:jid/config', (req, res) => {
  const jid = req.params.jid;
  const { welcome_enabled, goodbye_enabled, antilink_enabled, antispam_enabled, welcome_message, goodbye_message } = req.body;
  db.prepare(`
    INSERT INTO groups_config (jid, welcome_enabled, goodbye_enabled, antilink_enabled, antispam_enabled, welcome_message, goodbye_message)
    VALUES (@jid, @welcome_enabled, @goodbye_enabled, @antilink_enabled, @antispam_enabled, @welcome_message, @goodbye_message)
    ON CONFLICT(jid) DO UPDATE SET
      welcome_enabled=excluded.welcome_enabled, goodbye_enabled=excluded.goodbye_enabled,
      antilink_enabled=excluded.antilink_enabled, antispam_enabled=excluded.antispam_enabled,
      welcome_message=excluded.welcome_message, goodbye_message=excluded.goodbye_message,
      updated_at=datetime('now')
  `).run({
    jid,
    welcome_enabled: welcome_enabled ? 1 : 0,
    goodbye_enabled: goodbye_enabled ? 1 : 0,
    antilink_enabled: antilink_enabled ? 1 : 0,
    antispam_enabled: antispam_enabled ? 1 : 0,
    welcome_message: welcome_message || '',
    goodbye_message: goodbye_message || '',
  });
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// API MANAGER
// ---------------------------------------------------------------------------
router.get('/apis', (req, res) => {
  res.json(apiManager.listApiConfigs());
});

router.put('/apis/:name', (req, res) => {
  const config = apiManager.upsertApiConfig(req.params.name, req.body);
  res.json({ ...config, api_key_encrypted: config.api_key_encrypted ? '••••••••' : '' });
});

router.delete('/apis/:name', (req, res) => {
  apiManager.deleteApiConfig(req.params.name);
  res.json({ ok: true });
});

router.post('/apis/:name/test', async (req, res) => {
  try {
    const result = await apiManager.testApiConfig(req.params.name);
    res.json(result);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ---------------------------------------------------------------------------
// LOGS
// ---------------------------------------------------------------------------
router.get('/logs', (req, res) => {
  const { limit, offset, category, level, search } = req.query;
  res.json(getLogs({
    limit: limit ? parseInt(limit, 10) : 100,
    offset: offset ? parseInt(offset, 10) : 0,
    category: category || null,
    level: level || null,
    search: search || null,
  }));
});

// ---------------------------------------------------------------------------
// SERVER / DIAGNOSTICS
// ---------------------------------------------------------------------------
router.get('/server/status', (req, res) => {
  res.json({
    uptimeMs: Date.now() - START_TIME,
    serverUptimeMs: os.uptime() * 1000,
    cpu: { cores: os.cpus().length, loadAvg: os.loadavg() },
    memory: { totalBytes: os.totalmem(), freeBytes: os.freemem() },
    nodeVersion: process.version,
    pid: process.pid,
    whatsapp: whatsapp.getState(),
  });
});

router.post('/server/restart-bot', async (req, res) => {
  try {
    await whatsapp.restart();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/diagnostics/reconnect', async (req, res) => {
  try {
    await whatsapp.restart();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/diagnostics/health-check', async (req, res) => {
  const checks = {};
  checks.database = (() => { try { db.prepare('SELECT 1').get(); return 'ok'; } catch (e) { return `error: ${e.message}`; } })();
  checks.whatsapp = whatsapp.getState().status;
  checks.sessionStorage = fs.existsSync(path.join(__dirname, '..', '..', 'sessions')) ? 'ok' : 'missing';
  checks.diskWritable = (() => {
    try {
      const testFile = path.join(__dirname, '..', '..', 'data', '.healthcheck');
      fs.writeFileSync(testFile, 'ok');
      fs.unlinkSync(testFile);
      return 'ok';
    } catch (e) { return `error: ${e.message}`; }
  })();
  res.json({ checks, timestamp: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// BACKUP / RESTORE (settings, commands, config -- never raw WA credentials)
// ---------------------------------------------------------------------------
const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');
if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

router.post('/backup/create', (req, res) => {
  try {
    const data = {
      createdAt: new Date().toISOString(),
      settings: getAllSettings(),
      commands: db.prepare('SELECT * FROM commands').all(),
      autoFeatures: db.prepare('SELECT * FROM auto_features').all(),
      groupsConfig: db.prepare('SELECT * FROM groups_config').all(),
      // API configs backed up WITHOUT keys -- keys never leave the server.
      apiConfigs: apiManager.listApiConfigs().map((c) => ({ ...c, api_key_encrypted: undefined })),
    };
    const filename = `backup-${Date.now()}.json`;
    const filePath = path.join(BACKUP_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    const stat = fs.statSync(filePath);
    db.prepare('INSERT INTO backups (filename, size_bytes) VALUES (?, ?)').run(filename, stat.size);
    logger.info('system', `Backup created: ${filename}`);
    res.json({ filename, sizeBytes: stat.size });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/backup/list', (req, res) => {
  res.json(db.prepare('SELECT * FROM backups ORDER BY id DESC').all());
});

router.get('/backup/download/:filename', (req, res) => {
  const filePath = path.join(BACKUP_DIR, path.basename(req.params.filename));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Backup not found' });
  res.download(filePath);
});

router.post('/backup/restore/:filename', (req, res) => {
  try {
    const filePath = path.join(BACKUP_DIR, path.basename(req.params.filename));
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Backup not found' });
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

    const tx = db.transaction(() => {
      for (const [key, value] of Object.entries(data.settings || {})) setSetting(key, value);

      if (Array.isArray(data.commands)) {
        for (const cmd of data.commands) {
          db.prepare(`
            INSERT INTO commands (name, description, category, aliases, permission, scope, enabled, cooldown_ms, handler_key, config, is_builtin)
            VALUES (@name, @description, @category, @aliases, @permission, @scope, @enabled, @cooldown_ms, @handler_key, @config, @is_builtin)
            ON CONFLICT(name) DO UPDATE SET description=excluded.description, category=excluded.category,
              aliases=excluded.aliases, permission=excluded.permission, scope=excluded.scope,
              enabled=excluded.enabled, cooldown_ms=excluded.cooldown_ms, handler_key=excluded.handler_key, config=excluded.config
          `).run(cmd);
        }
      }
      if (Array.isArray(data.autoFeatures)) {
        for (const f of data.autoFeatures) {
          db.prepare(`
            INSERT INTO auto_features (key, enabled, config) VALUES (@key, @enabled, @config)
            ON CONFLICT(key) DO UPDATE SET enabled=excluded.enabled, config=excluded.config
          `).run(f);
        }
      }
    });
    tx();
    logger.info('system', `Backup restored: ${req.params.filename}`);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ---------------------------------------------------------------------------
// PAIRING
// ---------------------------------------------------------------------------
router.get('/pairing/status', (req, res) => {
  res.json(whatsapp.getState());
});

router.post('/pairing/request', async (req, res) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) return res.status(400).json({ error: 'phoneNumber is required' });
  try {
    const code = await whatsapp.requestPairingCode(phoneNumber);
    res.json({ code });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/pairing/logout', async (req, res) => {
  try {
    await whatsapp.logout();
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

module.exports = router;
