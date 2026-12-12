require("dotenv").config();
const createServer = require("./api/server");
const { initDb, addLog, db } = require("./db/database");
const commandManager = require("./commands");
const whatsapp = require("./whatsapp/connection");
const { handleMessages } = require("./whatsapp/dispatcher");
const logger = require("./utils/logger");

async function main() {
  await initDb();
  const loaded = commandManager.load();
  logger.info(`Loaded ${loaded} commands`);
  await addLog("system", `Server starting — ${loaded} commands loaded`);

  const app = createServer();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    logger.info(`King Veedour MD dashboard + API running on port ${PORT}`);
  });

  // Start the real WhatsApp connection
  await whatsapp.init();
  whatsapp.on("messages.upsert", handleMessages);

  whatsapp.on("group-participants.update", async (ev, sock) => {
    const s = db.data.settings;
    if (ev.action === "add" && s.welcomeEnabled) {
      for (const participant of ev.participants) {
        const text = s.welcomeMessage.replace("@user", `@${participant.split("@")[0]}`);
        await sock.sendMessage(ev.id, { text, mentions: [participant] }).catch(() => {});
      }
    }
    if (ev.action === "remove" && s.goodbyeEnabled) {
      for (const participant of ev.participants) {
        const text = s.goodbyeMessage.replace("@user", `@${participant.split("@")[0]}`);
        await sock.sendMessage(ev.id, { text, mentions: [participant] }).catch(() => {});
      }
    }
  });

  process.on("SIGTERM", async () => {
    await addLog("system", "Graceful shutdown (SIGTERM)");
    process.exit(0);
  });
  process.on("unhandledRejection", (err) => {
    logger.error(err, "Unhandled rejection");
  });
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
