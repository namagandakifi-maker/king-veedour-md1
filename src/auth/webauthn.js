/**
 * King Veedour MD - Passwordless Owner Authentication (WebAuthn / Passkeys)
 *
 * No password ever exists in this system. The very first owner device is
 * registered using a one-time setup token that is generated at server boot
 * and printed ONLY to the server console/logs (never sent over the network
 * unprompted) -- whoever controls the server process is the only one who
 * can read it and claim ownership. After that, every sign-in is a real
 * WebAuthn ceremony against the browser's authenticator (Face ID, Touch ID,
 * Windows Hello, a hardware key, etc).
 */
const crypto = require('crypto');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const { db, addLog, getSetting, setSetting } = require('../db/database');
const logger = require('../utils/logger');

// A stable, random per-installation owner user handle (NOT a secret, NOT a
// password -- WebAuthn just needs a consistent user identifier so multiple
// passkeys/devices can all belong to "the owner"). Generated once and
// persisted in settings.
function getOwnerUserId() {
  let id = getSetting('_webauthn_user_id');
  if (!id) {
    id = crypto.randomBytes(16).toString('base64url');
    setSetting('_webauthn_user_id', id);
  }
  return id;
}

const SESSION_COOKIE = 'kvmd_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SETUP_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getRpConfig(req) {
  // rpID must be the exact hostname the dashboard is served from (no scheme, no port).
  const envRpId = process.env.WEBAUTHN_RP_ID;
  const host = (req?.hostname || 'localhost').split(':')[0];
  const rpID = envRpId || host;
  const origin = process.env.WEBAUTHN_ORIGIN || `${req?.protocol || 'https'}://${req?.get?.('host') || host}`;
  return { rpID, rpName: 'King Veedour MD', origin };
}

// ---------------------------------------------------------------------------
// One-time setup token (printed to console at boot by server.js)
// ---------------------------------------------------------------------------
function generateSetupToken() {
  db.prepare('DELETE FROM setup_tokens WHERE used = 0 OR expires_at < datetime(\'now\')').run();
  const token = crypto.randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + SETUP_TOKEN_TTL_MS).toISOString();
  db.prepare('INSERT INTO setup_tokens (token, expires_at) VALUES (?, ?)').run(token, expiresAt);
  return token;
}

function isSetupTokenValid(token) {
  const row = db.prepare('SELECT * FROM setup_tokens WHERE token = ? AND used = 0').get(token);
  if (!row) return false;
  return new Date(row.expires_at).getTime() > Date.now();
}

function consumeSetupToken(token) {
  db.prepare('UPDATE setup_tokens SET used = 1 WHERE token = ?').run(token);
}

function hasAnyOwnerDevice() {
  const row = db.prepare('SELECT COUNT(*) as c FROM owner_devices').get();
  return row.c > 0;
}

// ---------------------------------------------------------------------------
// Registration (enrolling a new passkey/device)
// ---------------------------------------------------------------------------
async function startRegistration(req, { setupToken } = {}) {
  if (hasAnyOwnerDevice()) {
    // Adding an additional device requires an already-authenticated session.
    if (!req.session) throw new Error('Must be signed in to add another device.');
  } else {
    if (!setupToken || !isSetupTokenValid(setupToken)) {
      throw new Error('Invalid or expired setup token. Check the server console for the current one.');
    }
  }

  const { rpID, rpName } = getRpConfig(req);
  const existingDevices = db.prepare('SELECT credential_id FROM owner_devices').all();

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: Buffer.from(getOwnerUserId(), 'utf8'),
    userName: 'owner',
    userDisplayName: 'King Veedour MD Owner',
    attestationType: 'none',
    excludeCredentials: existingDevices.map((d) => ({ id: d.credential_id })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  });

  const challengeId = crypto.randomUUID();
  db.prepare('INSERT INTO webauthn_challenges (id, challenge, type) VALUES (?, ?, ?)')
    .run(challengeId, options.challenge, 'registration');

  return { options, challengeId };
}

async function finishRegistration(req, { challengeId, response, deviceName, setupToken }) {
  const challengeRow = db.prepare('SELECT * FROM webauthn_challenges WHERE id = ? AND type = ?').get(challengeId, 'registration');
  if (!challengeRow || Date.now() - new Date(challengeRow.created_at).getTime() > CHALLENGE_TTL_MS) {
    throw new Error('Registration challenge expired. Please try again.');
  }

  const { rpID, origin } = getRpConfig(req);
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: challengeRow.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error('Passkey registration could not be verified.');
  }

  const { credential } = verification.registrationInfo;
  db.prepare(`
    INSERT INTO owner_devices (device_name, credential_id, public_key, counter, transports)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    deviceName || 'Owner device',
    credential.id,
    Buffer.from(credential.publicKey).toString('base64url'),
    credential.counter || 0,
    JSON.stringify(response.response.transports || [])
  );

  db.prepare('DELETE FROM webauthn_challenges WHERE id = ?').run(challengeId);
  if (setupToken) consumeSetupToken(setupToken);

  addLog('info', 'security', `New owner device registered: ${deviceName || 'Owner device'}`);
  logger.info('security', `Owner passkey registered: ${deviceName || 'Owner device'}`);

  return true;
}

// ---------------------------------------------------------------------------
// Authentication (signing in with an existing passkey)
// ---------------------------------------------------------------------------
async function startAuthentication(req) {
  if (!hasAnyOwnerDevice()) throw new Error('No owner device registered yet. Complete first-time setup.');

  const { rpID } = getRpConfig(req);
  const devices = db.prepare('SELECT credential_id, transports FROM owner_devices').all();

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'preferred',
    allowCredentials: devices.map((d) => ({
      id: d.credential_id,
      transports: JSON.parse(d.transports || '[]'),
    })),
  });

  const challengeId = crypto.randomUUID();
  db.prepare('INSERT INTO webauthn_challenges (id, challenge, type) VALUES (?, ?, ?)')
    .run(challengeId, options.challenge, 'authentication');

  return { options, challengeId };
}

async function finishAuthentication(req, { challengeId, response }) {
  const challengeRow = db.prepare('SELECT * FROM webauthn_challenges WHERE id = ? AND type = ?').get(challengeId, 'authentication');
  if (!challengeRow || Date.now() - new Date(challengeRow.created_at).getTime() > CHALLENGE_TTL_MS) {
    throw new Error('Sign-in challenge expired. Please try again.');
  }

  const device = db.prepare('SELECT * FROM owner_devices WHERE credential_id = ?').get(response.id);
  if (!device) throw new Error('Unrecognized device/passkey.');

  const { rpID, origin } = getRpConfig(req);
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challengeRow.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: device.credential_id,
      publicKey: Buffer.from(device.public_key, 'base64url'),
      counter: device.counter,
      transports: JSON.parse(device.transports || '[]'),
    },
  });

  if (!verification.verified) throw new Error('Passkey sign-in could not be verified.');

  db.prepare("UPDATE owner_devices SET counter = ?, last_used_at = datetime('now') WHERE id = ?")
    .run(verification.authenticationInfo.newCounter, device.id);
  db.prepare('DELETE FROM webauthn_challenges WHERE id = ?').run(challengeId);

  const sessionId = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare('INSERT INTO sessions (id, owner_device_id, expires_at) VALUES (?, ?, ?)').run(sessionId, device.id, expiresAt);

  addLog('info', 'security', `Owner signed in from device: ${device.device_name}`);
  logger.info('security', `Owner signed in: ${device.device_name}`);

  return { sessionId, expiresAt };
}

function validateSession(sessionId) {
  if (!sessionId) return null;
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }
  return row;
}

function destroySession(sessionId) {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

function listDevices() {
  return db.prepare('SELECT id, device_name, created_at, last_used_at FROM owner_devices ORDER BY created_at').all();
}

function removeDevice(id) {
  db.prepare('DELETE FROM owner_devices WHERE id = ?').run(id);
  addLog('warn', 'security', `Owner device removed: id ${id}`);
}

module.exports = {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  generateSetupToken,
  isSetupTokenValid,
  hasAnyOwnerDevice,
  startRegistration,
  finishRegistration,
  startAuthentication,
  finishAuthentication,
  validateSession,
  destroySession,
  listDevices,
  removeDevice,
};
