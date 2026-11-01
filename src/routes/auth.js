const express = require('express');
const rateLimit = require('express-rate-limit');
const webauthn = require('../auth/webauthn');

const router = express.Router();

const authLimiter = rateLimit({ windowMs: 60_000, max: 20, standardHeaders: true, legacyHeaders: false });
router.use(authLimiter);

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: webauthn.SESSION_TTL_MS,
};

// Whether any owner device exists yet (frontend uses this to decide: show
// "first-time setup" vs "sign in with passkey").
router.get('/status', (req, res) => {
  res.json({
    setupComplete: webauthn.hasAnyOwnerDevice(),
    authenticated: !!req.session,
  });
});

// First-time setup: the server prints a one-time token to its own console
// at boot. The owner pastes that token here to register their first passkey.
router.post('/setup/begin', async (req, res) => {
  try {
    const { setupToken } = req.body;
    const { options, challengeId } = await webauthn.startRegistration(req, { setupToken });
    res.json({ options, challengeId });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/setup/finish', async (req, res) => {
  try {
    const { challengeId, response, deviceName, setupToken } = req.body;
    await webauthn.finishRegistration(req, { challengeId, response, deviceName, setupToken });
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Add another device once already signed in.
router.post('/devices/begin', async (req, res) => {
  if (!req.session) return res.status(401).json({ error: 'Sign in first.' });
  try {
    const { options, challengeId } = await webauthn.startRegistration(req, {});
    res.json({ options, challengeId });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/devices/finish', async (req, res) => {
  if (!req.session) return res.status(401).json({ error: 'Sign in first.' });
  try {
    const { challengeId, response, deviceName } = req.body;
    await webauthn.finishRegistration(req, { challengeId, response, deviceName });
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get('/devices', (req, res) => {
  if (!req.session) return res.status(401).json({ error: 'Sign in first.' });
  res.json({ devices: webauthn.listDevices() });
});

router.delete('/devices/:id', (req, res) => {
  if (!req.session) return res.status(401).json({ error: 'Sign in first.' });
  webauthn.removeDevice(req.params.id);
  res.json({ ok: true });
});

// Sign-in with an existing passkey.
router.post('/login/begin', async (req, res) => {
  try {
    const { options, challengeId } = await webauthn.startAuthentication(req);
    res.json({ options, challengeId });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/login/finish', async (req, res) => {
  try {
    const { challengeId, response } = req.body;
    const { sessionId } = await webauthn.finishAuthentication(req, { challengeId, response });
    res.cookie(webauthn.SESSION_COOKIE, sessionId, COOKIE_OPTS);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.post('/logout', (req, res) => {
  const sessionId = req.cookies?.[webauthn.SESSION_COOKIE];
  if (sessionId) webauthn.destroySession(sessionId);
  res.clearCookie(webauthn.SESSION_COOKIE);
  res.json({ ok: true });
});

module.exports = router;
