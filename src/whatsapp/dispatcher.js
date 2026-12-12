/**
 * Receives raw Baileys messages.upsert events, parses commands, enforces
 * permissions/cooldowns/enabled-state, and calls the matching command handler.
 */
const { db, addLog } = require("../db/database");
const commandManager = require("../commands");

function extractText(msg) {
  const m = msg.message;
  if (!m) return "";
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ""
  );
}

function getSenderNumber(msg) {
  const jid = msg.key.participant || msg.key.remoteJid || "";
  return jid.split("@")[0];
}

function isOwner(number) {
  const owner = (db.data.settings.ownerNumber || "").replace(/[^0-9]/g, "");
  return number === owner || db.data.sudo.includes(number);
}

async function handleMessages(upsert, sock) {
  if (upsert.type !== "notify") return;
  for (const msg of upsert.messages) {
    if (!msg.message || msg.key.fromMe) continue;
    db.data.stats.messagesSeen++;

    const text = extractText(msg).trim();
    const prefix = db.data.settings.prefix || ".";
    if (!text.startsWith(prefix)) continue;

    const senderNumber = getSenderNumber(msg);
    if (db.data.banned.includes(senderNumber)) continue;

    const isGroup = msg.key.remoteJid.endsWith("@g.us");
    if (db.data.settings.mode === "private" && !isOwner(senderNumber)) continue;

    const [rawCmd, ...args] = text.slice(prefix.length).trim().split(/\s+/);
    const cmdName = rawCmd.toLowerCase();
    const command = commandManager.get(cmdName);
    if (!command) continue;

    if (!commandManager.isEnabled(command.name)) continue;

    const override = db.data.commandOverrides[command.name] || {};
    const permission = override.permission ?? command.permission ?? "all";
    if (permission === "owner" && !isOwner(senderNumber)) {
      continue;
    }
    if (permission === "admin" && isGroup) {
      try {
        const meta = await sock.groupMetadata(msg.key.remoteJid);
        const participant = meta.participants.find((p) => p.id.startsWith(senderNumber));
        const isAdmin = participant?.admin === "admin" || participant?.admin === "superadmin";
        if (!isAdmin && !isOwner(senderNumber)) continue;
      } catch {
        continue;
      }
    }

    const groupOnly = override.groupOnly ?? command.groupOnly ?? false;
    const privateOnly = override.privateOnly ?? command.privateOnly ?? false;
    if (groupOnly && !isGroup) continue;
    if (privateOnly && isGroup) continue;

    const cooldownRemaining = commandManager.checkCooldown(command.name, senderNumber);
    if (cooldownRemaining > 0) continue;

    const ctx = {
      sock,
      msg,
      args,
      text,
      isGroup,
      chatId: msg.key.remoteJid,
      senderNumber,
      isOwner: isOwner(senderNumber),
      reply: (content) => sock.sendMessage(msg.key.remoteJid, typeof content === "string" ? { text: content } : content, { quoted: msg }),
      db
    };

    try {
      await command.handler(ctx);
      db.data.stats.commandsExecuted++;
      if (db.data.settings.logging) await addLog("command", `${command.name} executed by ${senderNumber}`);
    } catch (err) {
      await addLog("command", `${command.name} failed: ${err.message}`);
      try {
        await ctx.reply(`⚠️ Command failed: ${err.message}`);
      } catch {}
    }
    await db.write();
  }
}

module.exports = { handleMessages };
