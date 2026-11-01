/**
 * King Veedour MD - Auto Features Engine
 * Every feature here is DB-backed (auto_features table) and does nothing
 * unless the owner has switched it on in the dashboard. No feature is
 * simulated; each one makes a real Baileys call.
 */
const { db } = require('../db/database');
const logger = require('../utils/logger');

function getFeature(key) {
  const row = db.prepare('SELECT * FROM auto_features WHERE key = ?').get(key);
  if (!row) return { enabled: false, config: {} };
  let config = {};
  try { config = JSON.parse(row.config || '{}'); } catch (_) {}
  return { enabled: !!row.enabled, config };
}

function setFeature(key, enabled, config = null) {
  const existing = db.prepare('SELECT * FROM auto_features WHERE key = ?').get(key);
  const cfgJson = config !== null ? JSON.stringify(config) : (existing ? existing.config : '{}');
  db.prepare(`
    INSERT INTO auto_features (key, enabled, config, updated_at) VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET enabled = excluded.enabled, config = excluded.config, updated_at = datetime('now')
  `).run(key, enabled ? 1 : 0, cfgJson);
}

function listFeatures() {
  return db.prepare('SELECT * FROM auto_features').all();
}

function extractText(msg) {
  const m = msg.message;
  return (
    m?.conversation ||
    m?.extendedTextMessage?.text ||
    m?.imageMessage?.caption ||
    m?.videoMessage?.caption ||
    ''
  ).trim();
}

const LINK_REGEX = /(https?:\/\/|chat\.whatsapp\.com\/|wa\.me\/)/i;

async function runAutoFeaturesOnMessage(sock, msg) {
  const jid = msg.key.remoteJid;
  if (!jid) return;

  const autoRead = getFeature('auto_read');
  if (autoRead.enabled) {
    try { await sock.readMessages([msg.key]); } catch (e) { logger.error('automation', 'auto_read failed', { error: e.message }); }
  }

  const autoReact = getFeature('auto_react');
  if (autoReact.enabled) {
    const emojis = autoReact.config.emojis || ['👍', '❤️', '🔥'];
    const emoji = emojis[Math.floor(Math.random() * emojis.length)];
    try {
      await sock.sendMessage(jid, { react: { text: emoji, key: msg.key } });
    } catch (e) { logger.error('automation', 'auto_react failed', { error: e.message }); }
  }

  const autoTyping = getFeature('auto_typing');
  if (autoTyping.enabled) {
    try { await sock.sendPresenceUpdate('composing', jid); } catch (_) {}
  }

  // Anti-link (group-scoped, uses groups_config)
  if (jid.endsWith('@g.us')) {
    const groupCfg = db.prepare('SELECT * FROM groups_config WHERE jid = ?').get(jid);
    if (groupCfg?.antilink_enabled) {
      const text = extractText(msg);
      if (LINK_REGEX.test(text)) {
        try {
          await sock.sendMessage(jid, { delete: msg.key });
          await sock.sendMessage(jid, { text: `⚠️ Links are not allowed in this group.` });
          logger.info('automation', `Anti-link removed a message in ${jid}`);
        } catch (e) {
          logger.error('automation', 'anti-link delete failed (bot may not be admin)', { error: e.message });
        }
      }
    }
  }

  // Auto-reply (simple keyword match, owner-configured)
  const autoReply = getFeature('auto_reply');
  if (autoReply.enabled) {
    const text = extractText(msg).toLowerCase();
    const rules = autoReply.config.rules || [];
    for (const rule of rules) {
      if (rule.keyword && text.includes(rule.keyword.toLowerCase())) {
        try { await sock.sendMessage(jid, { text: rule.response }, { quoted: msg }); } catch (_) {}
        break;
      }
    }
  }
}

async function runGroupParticipantsUpdate(sock, event) {
  const { id: jid, participants, action } = event;
  const groupCfg = db.prepare('SELECT * FROM groups_config WHERE jid = ?').get(jid);
  if (!groupCfg) return;

  if (action === 'add' && groupCfg.welcome_enabled) {
    const message = groupCfg.welcome_message || 'Welcome to the group, {user}!';
    for (const p of participants) {
      const text = message.replace('{user}', `@${p.split('@')[0]}`);
      try { await sock.sendMessage(jid, { text, mentions: [p] }); } catch (e) { logger.error('automation', 'welcome message failed', { error: e.message }); }
    }
  }

  if (action === 'remove' && groupCfg.goodbye_enabled) {
    const message = groupCfg.goodbye_message || 'Goodbye, {user}.';
    for (const p of participants) {
      const text = message.replace('{user}', `@${p.split('@')[0]}`);
      try { await sock.sendMessage(jid, { text, mentions: [p] }); } catch (e) { logger.error('automation', 'goodbye message failed', { error: e.message }); }
    }
  }
}

module.exports = {
  getFeature,
  setFeature,
  listFeatures,
  runAutoFeaturesOnMessage,
  runGroupParticipantsUpdate,
};
