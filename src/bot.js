import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";
import P from "pino";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const AUTH_DIR = path.join(ROOT, "data", "auth");
const PREFIX = process.env.BOT_PREFIX || ".";
const BOT_NAME = process.env.BOT_NAME || "KING VEEDOUR MD";
let sock;
let connecting = false;
let status = { connected: false, state: "offline", phone: null, lastConnected: null };
let onStatus = () => {};
let onLog = () => {};
let mode = process.env.BOT_MODE || "private";

const log = (message) => {
  const entry = { time: new Date().toISOString(), message: String(message).slice(0, 400) };
  onLog(entry);
  console.log(`[BOT] ${entry.message}`);
};
const setStatus = (patch) => {
  status = { ...status, ...patch };
  onStatus(status);
};

export function getBotStatus() { return { ...status, mode }; }
export function setBotMode(next) {
  if (next === "public" || next === "private") mode = next;
  return mode;
}
export function setBotCallbacks(callbacks) {
  onStatus = callbacks.onStatus || onStatus;
  onLog = callbacks.onLog || onLog;
}

export async function startBot() {
  if (connecting || status.connected) return;
  connecting = true;
  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();
    sock = makeWASocket({
      version,
      auth: state,
      logger: P({ level: "silent" }),
      printQRInTerminal: false,
      browser: ["KING VEEDOUR MD", "Chrome", "1.0.0"],
      markOnlineOnConnect: false,
      syncFullHistory: false
    });

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === "open") {
        const me = sock.user?.id || "";
        setStatus({ connected: true, state: "connected", phone: me.split(":")[0], lastConnected: new Date().toISOString() });
        log("WhatsApp connected successfully.");
      } else if (connection === "close") {
        setStatus({ connected: false, state: "disconnected" });
        const code = lastDisconnect?.error?.output?.statusCode;
        log(`WhatsApp connection closed (${code ?? "unknown"}).`);
        if (code !== DisconnectReason.loggedOut) {
          setTimeout(() => startBot().catch((e) => log(e.message)), 5000);
        } else {
          log("This WhatsApp session was logged out. Clear the old session before pairing again.");
        }
      } else if (connection === "connecting") {
        setStatus({ connected: false, state: "connecting" });
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify") return;
      for (const msg of messages) {
        try { await handleMessage(msg); }
        catch (error) { log(`Message handler error: ${error.message}`); }
      }
    });
  } catch (error) {
    log(`Startup error: ${error.message}`);
    setStatus({ connected: false, state: "error" });
    throw error;
  } finally {
    connecting = false;
  }
}

async function handleMessage(msg) {
  if (!msg.message || msg.key.fromMe) return;
  const jid = msg.key.remoteJid;
  if (!jid || jid === "status@broadcast") return;
  const text = msg.message.conversation ||
    msg.message.extendedTextMessage?.text ||
    msg.message.imageMessage?.caption || "";
  if (!text.startsWith(PREFIX)) return;
  const [rawCommand] = text.slice(PREFIX.length).trim().split(/\s+/);
  const command = (rawCommand || "").toLowerCase();
  const isGroup = jid.endsWith("@g.us");
  const sender = msg.key.participant || jid;
  const reply = (body) => sock.sendMessage(jid, { text: body }, { quoted: msg });

  // In private mode, only respond to the linked account owner in private chats.
  const ownerNumber = (process.env.OWNER_WHATSAPP_NUMBER || "").replace(/\D/g, "");
  const senderNumber = sender.split("@")[0].split(":")[0];
  const isOwner = ownerNumber && senderNumber === ownerNumber;
  if (mode === "private" && !isOwner) return;

  const menu = [
    `👑 *${BOT_NAME} V5.0.0*`,
    "",
    "┏━━〔 ⚡ GENERAL 〕",
    `${PREFIX}menu  - Show commands`,
    `${PREFIX}ping  - Check response`,
    `${PREFIX}botinfo - Bot information`,
    `${PREFIX}time  - Current time`,
    "┗━━━━━━━━━━━━",
    "",
    "┏━━〔 🛠️ GROUP 〕",
    `${PREFIX}groupid - Show group ID`,
    `${PREFIX}admins - List group admins`,
    "┗━━━━━━━━━━━━",
    "",
    "┏━━〔 👑 OWNER 〕",
    `${PREFIX}mode public|private - Change access mode`,
    "┗━━━━━━━━━━━━",
    "",
    "Fast • Stable • Respectful"
  ].join("\n");

  switch (command) {
    case "menu":
    case "help": {
      // Use the most recently uploaded dashboard image, falling back to the supplied starter image.
      const uploadsDir = path.join(ROOT, "public", "uploads");
      let imagePath = path.join(ROOT, "public", "default-picture.png");
      if (fs.existsSync(uploadsDir)) {
        const latest = fs.readdirSync(uploadsDir)
          .filter(name => /^bot-picture-.*\\.(png|jpe?g|webp)$/i.test(name))
          .sort()
          .reverse()[0];
        if (latest) imagePath = path.join(uploadsDir, latest);
      }
      if (fs.existsSync(imagePath)) {
        await sock.sendMessage(jid, { image: fs.readFileSync(imagePath), caption: menu }, { quoted: msg });
      } else {
        await reply(menu);
      }
      break;
    }
    case "ping":
      await reply("🏓 Pong! KING VEEDOUR MD is responding.");
      break;
    case "botinfo":
      await reply(`👑 ${BOT_NAME}\nVersion: 5.0.0\nMode: ${mode}\nStatus: online`);
      break;
    case "time":
      await reply(`🕒 ${new Date().toLocaleString()}`);
      break;
    case "groupid":
      if (!isGroup) return reply("This command works inside a group.");
      await reply(`Group ID:\n${jid}`);
      break;
    case "admins":
      if (!isGroup) return reply("This command works inside a group.");
      try {
        const metadata = await sock.groupMetadata(jid);
        const admins = metadata.participants.filter(p => p.admin).map(p => `• @${p.id.split("@")[0]}`);
        await sock.sendMessage(jid, { text: `👮 Group admins:\n${admins.join("\n") || "No admins found."}`, mentions: metadata.participants.filter(p => p.admin).map(p => p.id) }, { quoted: msg });
      } catch { await reply("I could not read the group admin list."); }
      break;
    default:
      break;
  }
}

export async function requestPairingCode(phoneNumber) {
  if (!phoneNumber || !/^\d{10,15}$/.test(phoneNumber)) {
    throw new Error("Enter a valid phone number with country code, digits only.");
  }
  await startBot();
  if (!sock) throw new Error("WhatsApp connection is not ready. Try again in a moment.");
  if (sock.authState?.creds?.registered) {
    throw new Error("A WhatsApp session is already registered. Log out the linked device first if you need to pair another number.");
  }
  const code = await sock.requestPairingCode(phoneNumber);
  return code;
}

export async function logoutBot() {
  if (sock) {
    try { await sock.logout(); } catch {}
    sock = undefined;
  }
  setStatus({ connected: false, state: "offline", phone: null });
}
