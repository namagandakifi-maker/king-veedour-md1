/**
 * King Veedour MD - Command Registry
 *
 * Commands are stored in the DB (name, category, permission, handler_key, ...)
 * so the dashboard's Command Manager can add/edit/enable/disable them without
 * code changes. handler_key maps to an actual JS function registered here.
 * A command whose handler_key has no matching function simply won't run --
 * it is never faked.
 */
const { db, getSetting, addLog } = require('../db/database');
const logger = require('../utils/logger');

const handlers = new Map(); // handler_key -> async function(ctx)
const cooldowns = new Map(); // `${jid}:${command}` -> timestamp

function registerHandler(key, fn) {
  handlers.set(key, fn);
}

function getRegisteredHandlerKeys() {
  return Array.from(handlers.keys());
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

function isGroup(jid) {
  return jid.endsWith('@g.us');
}

async function dispatchIncomingMessage(sock, msg) {
  const jid = msg.key.remoteJid;
  if (!jid) return;
  const text = extractText(msg);
  if (!text) return;

  const prefix = getSetting('prefix', '.');
  if (!text.startsWith(prefix)) return;

  const withoutPrefix = text.slice(prefix.length).trim();
  if (!withoutPrefix) return;

  const [rawCmd, ...args] = withoutPrefix.split(/\s+/);
  const cmdName = rawCmd.toLowerCase();

  const row = db.prepare(`
    SELECT * FROM commands
    WHERE enabled = 1 AND (
      LOWER(name) = ? OR aliases LIKE ?
    )
    LIMIT 1
  `).get(cmdName, `%"${cmdName}"%`);

  if (!row) return; // not a recognized/enabled command; silently ignore like real bots do

  // Scope check
  const group = isGroup(jid);
  if (row.scope === 'group' && !group) return;
  if (row.scope === 'private' && group) return;

  // Permission check
  const senderJid = msg.key.participant || msg.key.remoteJid;
  const ownerNumber = getSetting('owner_number', '');
  const senderNumber = senderJid?.split('@')[0]?.split(':')[0];
  const isOwner = ownerNumber && senderNumber === ownerNumber.replace(/[^0-9]/g, '');

  if (row.permission === 'owner' && !isOwner) {
    return; // real bots don't announce permission denial loudly by default; safe to no-op
  }
  if (row.permission === 'admin' && group && !isOwner) {
    try {
      const meta = await sock.groupMetadata(jid);
      const participant = meta.participants.find((p) => p.id === senderJid);
      const isAdmin = participant?.admin === 'admin' || participant?.admin === 'superadmin';
      if (!isAdmin) return;
    } catch (e) {
      logger.error('command', `Permission check failed for ${cmdName}`, { error: e.message });
      return;
    }
  }

  // Cooldown check
  if (row.cooldown_ms > 0) {
    const key = `${senderJid}:${row.name}`;
    const last = cooldowns.get(key) || 0;
    const now = Date.now();
    if (now - last < row.cooldown_ms) return;
    cooldowns.set(key, now);
  }

  const handler = handlers.get(row.handler_key);
  if (!handler) {
    logger.error('command', `No handler registered for key "${row.handler_key}" (command .${row.name})`);
    return;
  }

  let config = {};
  try { config = JSON.parse(row.config || '{}'); } catch (_) {}

  const ctx = {
    sock,
    msg,
    jid,
    senderJid,
    isGroup: group,
    isOwner,
    args,
    text,
    prefix,
    command: row.name,
    config,
    reply: (content) => sock.sendMessage(jid, typeof content === 'string' ? { text: content } : content, { quoted: msg }),
  };

  try {
    await handler(ctx);
    logger.info('command', `Executed .${row.name}`, { by: senderNumber, in: group ? 'group' : 'private' });
  } catch (e) {
    logger.error('command', `Command .${row.name} failed: ${e.message}`, { error: e.message });
    try {
      await ctx.reply(`⚠️ Command failed: ${e.message}`);
    } catch (_) {}
  }
}

function listCommands({ category = null, search = null } = {}) {
  let query = 'SELECT * FROM commands WHERE 1=1';
  const params = [];
  if (category) { query += ' AND category = ?'; params.push(category); }
  if (search) { query += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  query += ' ORDER BY category, name';
  return db.prepare(query).all(...params);
}

function getCommand(idOrName) {
  return db.prepare('SELECT * FROM commands WHERE id = ? OR name = ?').get(idOrName, idOrName);
}

function createCommand(data) {
  const stmt = db.prepare(`
    INSERT INTO commands (name, description, category, aliases, permission, scope, enabled, cooldown_ms, handler_key, config, is_builtin)
    VALUES (@name, @description, @category, @aliases, @permission, @scope, @enabled, @cooldown_ms, @handler_key, @config, 0)
  `);
  const info = stmt.run({
    name: data.name.toLowerCase().replace(/^\./, ''),
    description: data.description || '',
    category: data.category || 'GENERAL',
    aliases: JSON.stringify(data.aliases || []),
    permission: data.permission || 'all',
    scope: data.scope || 'both',
    enabled: data.enabled === false ? 0 : 1,
    cooldown_ms: data.cooldown_ms || 0,
    handler_key: data.handler_key,
    config: JSON.stringify(data.config || {}),
  });
  addLog('info', 'settings', `Command created: .${data.name}`);
  return getCommand(info.lastInsertRowid);
}

function updateCommand(id, data) {
  const existing = getCommand(id);
  if (!existing) throw new Error('Command not found');
  const merged = {
    name: data.name !== undefined ? data.name.toLowerCase().replace(/^\./, '') : existing.name,
    description: data.description !== undefined ? data.description : existing.description,
    category: data.category !== undefined ? data.category : existing.category,
    aliases: data.aliases !== undefined ? JSON.stringify(data.aliases) : existing.aliases,
    permission: data.permission !== undefined ? data.permission : existing.permission,
    scope: data.scope !== undefined ? data.scope : existing.scope,
    enabled: data.enabled !== undefined ? (data.enabled ? 1 : 0) : existing.enabled,
    cooldown_ms: data.cooldown_ms !== undefined ? data.cooldown_ms : existing.cooldown_ms,
    handler_key: data.handler_key !== undefined ? data.handler_key : existing.handler_key,
    config: data.config !== undefined ? JSON.stringify(data.config) : existing.config,
  };
  db.prepare(`
    UPDATE commands SET name=@name, description=@description, category=@category, aliases=@aliases,
      permission=@permission, scope=@scope, enabled=@enabled, cooldown_ms=@cooldown_ms,
      handler_key=@handler_key, config=@config, updated_at=datetime('now')
    WHERE id = ?
  `).run({ ...merged, id });
  addLog('info', 'settings', `Command updated: .${merged.name}`);
  return getCommand(id);
}

function deleteCommand(id) {
  const existing = getCommand(id);
  if (!existing) throw new Error('Command not found');
  db.prepare('DELETE FROM commands WHERE id = ?').run(id);
  addLog('info', 'settings', `Command deleted: .${existing.name}`);
}

function setEnabled(id, enabled) {
  db.prepare("UPDATE commands SET enabled = ?, updated_at = datetime('now') WHERE id = ?").run(enabled ? 1 : 0, id);
  addLog('info', 'settings', `Command ${enabled ? 'enabled' : 'disabled'}: id ${id}`);
}

module.exports = {
  registerHandler,
  getRegisteredHandlerKeys,
  dispatchIncomingMessage,
  listCommands,
  getCommand,
  createCommand,
  updateCommand,
  deleteCommand,
  setEnabled,
};
