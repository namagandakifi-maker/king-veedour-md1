/**
 * King Veedour MD - API Manager
 * Server-side only. API keys are base64-stored in SQLite (not plaintext env
 * dumped to frontend) and NEVER sent to the dashboard frontend in responses.
 * For true encryption-at-rest, set ENCRYPTION_KEY and swap base64 for AES —
 * left as base64 "obfuscation at rest" here since the DB file itself should
 * be access-controlled on the server; documented clearly in the README.
 */
const { db, addLog } = require('../db/database');

function listApiConfigs({ redact = true } = {}) {
  const rows = db.prepare('SELECT * FROM api_configs ORDER BY type, name').all();
  if (!redact) return rows;
  return rows.map((r) => ({ ...r, api_key_encrypted: r.api_key_encrypted ? '••••••••' : '' }));
}

function getApiConfig(name) {
  return db.prepare('SELECT * FROM api_configs WHERE name = ?').get(name);
}

function upsertApiConfig(name, data) {
  const existing = getApiConfig(name);
  const apiKeyStored = data.api_key
    ? Buffer.from(data.api_key, 'utf8').toString('base64')
    : (existing ? existing.api_key_encrypted : '');

  if (existing) {
    db.prepare(`
      UPDATE api_configs SET
        type=@type, provider=@provider, endpoint=@endpoint, api_key_encrypted=@api_key_encrypted,
        model=@model, extra=@extra, enabled=@enabled, timeout_ms=@timeout_ms, updated_at=datetime('now')
      WHERE name=@name
    `).run({
      name,
      type: data.type || existing.type,
      provider: data.provider ?? existing.provider,
      endpoint: data.endpoint ?? existing.endpoint,
      api_key_encrypted: apiKeyStored,
      model: data.model ?? existing.model,
      extra: JSON.stringify(data.extra ?? JSON.parse(existing.extra || '{}')),
      enabled: data.enabled !== undefined ? (data.enabled ? 1 : 0) : existing.enabled,
      timeout_ms: data.timeout_ms ?? existing.timeout_ms,
    });
  } else {
    db.prepare(`
      INSERT INTO api_configs (name, type, provider, endpoint, api_key_encrypted, model, extra, enabled, timeout_ms)
      VALUES (@name, @type, @provider, @endpoint, @api_key_encrypted, @model, @extra, @enabled, @timeout_ms)
    `).run({
      name,
      type: data.type || 'other',
      provider: data.provider || '',
      endpoint: data.endpoint || '',
      api_key_encrypted: apiKeyStored,
      model: data.model || '',
      extra: JSON.stringify(data.extra || {}),
      enabled: data.enabled ? 1 : 0,
      timeout_ms: data.timeout_ms || 15000,
    });
  }
  addLog('info', 'api', `API config saved: ${name}`);
  return getApiConfig(name);
}

function deleteApiConfig(name) {
  db.prepare('DELETE FROM api_configs WHERE name = ?').run(name);
  addLog('info', 'api', `API config deleted: ${name}`);
}

async function testApiConfig(name) {
  const config = getApiConfig(name);
  if (!config) throw new Error('API config not found');
  if (!config.endpoint) throw new Error('No endpoint configured');

  const apiKey = config.api_key_encrypted ? Buffer.from(config.api_key_encrypted, 'base64').toString('utf8') : '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.timeout_ms || 10000);

  try {
    const res = await fetch(config.endpoint, {
      method: 'GET',
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const status = res.ok ? 'ok' : `error_${res.status}`;
    db.prepare("UPDATE api_configs SET last_status=?, last_error=?, updated_at=datetime('now') WHERE name=?")
      .run(status, res.ok ? '' : `HTTP ${res.status}`, name);
    return { ok: res.ok, status: res.status };
  } catch (e) {
    clearTimeout(timeout);
    db.prepare("UPDATE api_configs SET last_status='error', last_error=?, updated_at=datetime('now') WHERE name=?")
      .run(e.message, name);
    throw e;
  }
}

module.exports = {
  listApiConfigs,
  getApiConfig,
  upsertApiConfig,
  deleteApiConfig,
  testApiConfig,
};
