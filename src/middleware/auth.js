const { validateSession, SESSION_COOKIE } = require('../auth/webauthn');

/**
 * Attaches req.session if a valid owner session cookie is present.
 * Does NOT block the request -- use requireOwner() for that.
 */
function attachSession(req, res, next) {
  const sessionId = req.cookies?.[SESSION_COOKIE];
  const session = validateSession(sessionId);
  req.session = session || null;
  next();
}

/**
 * Blocks any request that isn't from an authenticated owner device.
 * This is what keeps the control panel from being "publicly controllable
 * by random visitors" as required.
 */
function requireOwner(req, res, next) {
  if (!req.session) {
    return res.status(401).json({ error: 'Not authenticated. Sign in with your passkey.' });
  }
  next();
}

module.exports = { attachSession, requireOwner };
