const { addLog } = require('../db/database');

/**
 * Central logger. Writes to stdout (for PM2/Railway logs) AND the DB
 * (so the dashboard's Logs section shows real history, not fake entries).
 */
function log(level, category, message, meta = {}) {
  const line = `[${new Date().toISOString()}] [${level.toUpperCase()}] [${category}] ${message}`;
  if (level === 'error') console.error(line, meta && Object.keys(meta).length ? meta : '');
  else if (level === 'warn') console.warn(line, meta && Object.keys(meta).length ? meta : '');
  else console.log(line, meta && Object.keys(meta).length ? meta : '');
  try {
    addLog(level, category, message, meta);
  } catch (e) {
    console.error('Failed to persist log to DB:', e.message);
  }
}

module.exports = {
  info: (category, message, meta) => log('info', category, message, meta),
  warn: (category, message, meta) => log('warn', category, message, meta),
  error: (category, message, meta) => log('error', category, message, meta),
};
