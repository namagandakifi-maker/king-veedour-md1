const express = require("express");
const os = require("os");
const { db } = require("../../db/database");
const commandManager = require("../../commands");
const whatsapp = require("../../whatsapp/connection");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();

router.get("/overview", requireAuth, (req, res) => {
  const all = commandManager.list();
  const enabled = all.filter((c) => c.enabled).length;
  const cpus = os.cpus();
  const cpuUsagePercent = Math.round(
    (cpus.reduce((acc, c) => acc + (c.times.user + c.times.sys) / (c.times.user + c.times.sys + c.times.idle), 0) / cpus.length) * 100
  );

  res.json({
    botName: db.data.settings.botName,
    version: db.data.settings.version,
    owner: db.data.settings.ownerName,
    ownerNumber: db.data.settings.ownerNumber,
    whatsappStatus: whatsapp.status,
    botStatus: whatsapp.status === "connected" ? "online" : "offline",
    commandCount: all.length,
    enabledCommands: enabled,
    disabledCommands: all.length - enabled,
    uptimeMs: whatsapp.getUptimeMs(),
    serverUptimeSec: os.uptime(),
    processUptimeSec: process.uptime(),
    cpuUsagePercent,
    ramUsageMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    totalRamMB: Math.round(os.totalmem() / 1024 / 1024),
    storageInfo: "See /api/server/disk for disk usage",
    nodeVersion: process.version,
    lastConnection: db.data.pairing.lastConnection,
    lastError: db.data.pairing.lastError,
    recentActivity: db.data.logs.slice(0, 15),
    commandsExecuted: db.data.stats.commandsExecuted,
    messagesSeen: db.data.stats.messagesSeen
  });
});

module.exports = router;
