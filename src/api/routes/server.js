const express = require("express");
const os = require("os");
const fs = require("fs");
const { requireAuth } = require("../../middleware/auth");
const { addLog } = require("../../db/database");
const whatsapp = require("../../whatsapp/connection");

const router = express.Router();
router.use(requireAuth);

router.get("/status", (req, res) => {
  res.json({
    online: true,
    nodeVersion: process.version,
    platform: os.platform(),
    arch: os.arch(),
    cpuCount: os.cpus().length,
    totalRamMB: Math.round(os.totalmem() / 1024 / 1024),
    freeRamMB: Math.round(os.freemem() / 1024 / 1024),
    processRamMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    serverUptimeSec: os.uptime(),
    processUptimeSec: process.uptime(),
    loadAverage: os.loadavg(),
    whatsappStatus: whatsapp.status
  });
});

router.get("/disk", (req, res) => {
  try {
    const stats = fs.statSync(process.cwd());
    res.json({ note: "Full disk usage depends on your host. On Render, check the service's Disk tab; on a VPS, run `df -h`.", cwd: process.cwd() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post("/restart", async (req, res) => {
  await addLog("system", "Server restart triggered from dashboard");
  res.json({ success: true, message: "Restarting — your process manager (PM2/Render) will bring it back up." });
  setTimeout(() => process.exit(0), 1000);
});

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    whatsapp: whatsapp.status,
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
