require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const { initDefaultSettings, addLog } = require('./db/database');
const { seedCommands } = require('./commands/seed');
require('./commands/loadHandlers'); // populates the handler registry
const logger = require('./utils/logger');
const { attachSession, requireOwner } = require('./middleware/auth');
const webauthn = require('./auth/webauthn');
const whatsapp = require('./whatsapp/bot');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');

const PORT = process.env.PORT || 3000;
const app = express();

// ---------------------------------------------------------------------------
// Boot-time setup
// ---------------------------------------------------------------------------
initDefaultSettings();
seedCommands();

// ---------------------------------------------------------------------------
// Security middleware
// ---------------------------------------------------------------------------
app.set('trust proxy', 1); // needed on Railway/behind a reverse proxy for correct protocol/IP
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains');
  }
  next();
});
app.use(cors({ origin: process.env.PUBLIC_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());
app.use(attachSession);

const globalLimiter = rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false });
app.use('/api/', globalLimiter);

// ---------------------------------------------------------------------------
// Public health endpoint (no auth, required for uptime monitors / Railway)
// ---------------------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ---------------------------------------------------------------------------
// Auth routes (public: setup/login ceremonies happen before a session exists)
// ---------------------------------------------------------------------------
app.use('/api/auth', authRoutes);

// ---------------------------------------------------------------------------
// Pairing status is readable without auth ONLY to drive the pairing page's
// live status display before the owner is signed in on a fresh device --
// but requesting an actual pairing code requires the owner session.
// ---------------------------------------------------------------------------
app.get('/api/pairing/status', (req, res) => {
  res.json(whatsapp.getState());
});

// ---------------------------------------------------------------------------
// Everything else under /api requires an authenticated owner session.
// ---------------------------------------------------------------------------
app.use('/api', requireOwner, dashboardRoutes);

// ---------------------------------------------------------------------------
// Static frontend
// ---------------------------------------------------------------------------
app.use('/pair', express.static(path.join(__dirname, '..', 'public', 'pair')));
app.use(express.static(path.join(__dirname, '..', 'public', 'dashboard')));
app.use('/assets', express.static(path.join(__dirname, '..', 'public', 'assets')));

app.get('/pair', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'pair', 'index.html'));
});
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard', 'index.html'));
});

// ---------------------------------------------------------------------------
// Error handler
// ---------------------------------------------------------------------------
app.use((err, req, res, next) => {
  logger.error('system', `Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
const server = app.listen(PORT, () => {
  logger.info('system', `King Veedour MD server listening on port ${PORT}`);
  console.log('');
  console.log('========================================================');
  console.log('  KING VEEDOUR MD - Server started');
  console.log(`  Dashboard: http://localhost:${PORT}`);
  console.log(`  Pairing:   http://localhost:${PORT}/pair`);
  console.log(`  Health:    http://localhost:${PORT}/api/health`);
  console.log('========================================================');

  if (!webauthn.hasAnyOwnerDevice()) {
    const token = webauthn.generateSetupToken();
    console.log('');
    console.log('  >>> NO OWNER DEVICE REGISTERED YET <<<');
    console.log('  Open the dashboard and complete first-time passkey setup');
    console.log('  using this ONE-TIME token (valid 30 minutes):');
    console.log('');
    console.log(`  ${token}`);
    console.log('');
    console.log('  This token is only ever shown in this server console.');
    console.log('========================================================');
  }
  console.log('');
});

// Attempt to resume any existing WhatsApp session on boot.
whatsapp.startSocket().catch((e) => {
  logger.error('whatsapp', `Initial socket start failed: ${e.message}`);
});

// ---------------------------------------------------------------------------
// Graceful shutdown
// ---------------------------------------------------------------------------
function shutdown(signal) {
  logger.info('system', `Received ${signal}, shutting down gracefully`);
  server.close(() => {
    logger.info('system', 'HTTP server closed');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  logger.error('system', `Uncaught exception: ${err.message}`, { stack: err.stack });
});
process.on('unhandledRejection', (reason) => {
  logger.error('system', `Unhandled rejection: ${reason}`);
});

module.exports = app;
