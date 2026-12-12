/**
 * Real Baileys WhatsApp connection layer.
 * - Phone-number pairing code (no QR as primary)
 * - Session persistence to disk (SESSION_DIR)
 * - Automatic reconnect on drop (unless logged out)
 * - Connection-state + logout detection exposed via EventEmitter
 *
 * This module never invents a pairing code. requestPairingCode() returns
 * exactly what sock.requestPairingCode() gives back from WhatsApp, or throws.
 */
const path = require("path");
const fs = require("fs");
const { EventEmitter } = require("events");
const makeWASocket = require("@whiskeysockets/baileys").default;
const {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require("@whiskeysockets/baileys");
const pino = require("pino");
const { addLog, db } = require("../db/database");

const SESSION_DIR = process.env.SESSION_DIR || path.join(__dirname, "../../data/auth");
if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR, { recursive: true });

class WhatsAppManager extends EventEmitter {
  constructor() {
    super();
    this.sock = null;
    this.status = "disconnected"; // disconnected | connecting | pairing_required | connected | logged_out | error
    this.pairingCode = null;
    this.pairingInFlight = false;
    this.qr = null;
    this.startedAt = null;
    this.reconnectAttempts = 0;
  }

  async init() {
    const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
    const { version } = await fetchLatestBaileysVersion();

    this.sock = makeWASocket({
      version,
      auth: state,
      printQRInTerminal: false,
      logger: pino({ level: "silent" }),
      browser: ["King Veedour MD", "Chrome", "4.0.0"],
      generateHighQualityLinkPreview: true
    });

    this.setStatus(this.sock.authState?.creds?.registered ? "connecting" : "pairing_required");

    this.sock.ev.on("creds.update", saveCreds);

    this.sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) this.qr = qr; // available as fallback, not primary flow

      if (connection === "connecting") {
        this.setStatus("connecting");
      }

      if (connection === "open") {
        this.setStatus("connected");
        this.startedAt = Date.now();
        this.reconnectAttempts = 0;
        this.pairingCode = null;
        db.data.pairing.lastConnection = new Date().toISOString();
        db.data.pairing.status = "connected";
        await db.write();
        await addLog("whatsapp", "WhatsApp connected successfully");
        this.emit("connected", this.sock);
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const isLoggedOut = statusCode === DisconnectReason.loggedOut;

        if (isLoggedOut) {
          this.setStatus("logged_out");
          await addLog("whatsapp", "WhatsApp session logged out. Re-pairing required.");
          // clear session so a fresh pairing can happen
          fs.rmSync(SESSION_DIR, { recursive: true, force: true });
          fs.mkdirSync(SESSION_DIR, { recursive: true });
          this.emit("logged_out");
        } else {
          this.setStatus("disconnected");
          db.data.pairing.lastError = lastDisconnect?.error?.message || "connection closed";
          await db.write();
          await addLog("whatsapp", `WhatsApp disconnected: ${db.data.pairing.lastError}. Reconnecting...`);
          this.reconnectAttempts++;
          const delay = Math.min(30000, 2000 * this.reconnectAttempts);
          setTimeout(() => this.init().catch((e) => addLog("error", `Reconnect failed: ${e.message}`)), delay);
        }
      }
    });

    this.sock.ev.on("messages.upsert", (m) => this.emit("messages.upsert", m, this.sock));
    this.sock.ev.on("group-participants.update", (ev) => this.emit("group-participants.update", ev, this.sock));

    return this.sock;
  }

  setStatus(status) {
    this.status = status;
    db.data.pairing.status = status;
    db.write().catch(() => {});
    this.emit("status", status);
  }

  /**
   * Requests a REAL pairing code from WhatsApp for the given phone number.
   * Throws if WhatsApp rejects the request or if already registered.
   */
  async requestPairingCode(phoneNumber) {
    if (!this.sock) throw new Error("WhatsApp socket not initialized yet");
    if (this.sock.authState?.creds?.registered) {
      throw new Error("Already paired. Log out first to re-pair.");
    }
    if (this.pairingInFlight) {
      throw new Error("A pairing request is already in progress. Wait for it to finish.");
    }
    const cleaned = phoneNumber.replace(/[^0-9]/g, "");
    if (cleaned.length < 8) throw new Error("Invalid phone number");

    this.pairingInFlight = true;
    try {
      const code = await this.sock.requestPairingCode(cleaned);
      this.pairingCode = code;
      this.setStatus("pairing_required");
      await addLog("pairing", `Pairing code requested for ${cleaned}`);
      return code;
    } catch (err) {
      await addLog("pairing", `Pairing request failed for ${cleaned}: ${err.message}`);
      throw err;
    } finally {
      this.pairingInFlight = false;
    }
  }

  async logout() {
    if (this.sock) {
      try {
        await this.sock.logout();
      } catch (e) {
        /* ignore - we clear session regardless */
      }
    }
    fs.rmSync(SESSION_DIR, { recursive: true, force: true });
    fs.mkdirSync(SESSION_DIR, { recursive: true });
    this.setStatus("disconnected");
    await addLog("whatsapp", "Manual logout triggered from dashboard");
  }

  getUptimeMs() {
    return this.startedAt ? Date.now() - this.startedAt : 0;
  }
}

module.exports = new WhatsAppManager();
