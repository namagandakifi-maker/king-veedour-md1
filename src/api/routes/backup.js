const express = require("express");
const { db, addLog, DB_FILE } = require("../../db/database");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/create", async (req, res) => {
  // safe backup: settings, commands, logs, sudo/ban lists — never the raw WhatsApp auth session
  const safeBackup = {
    createdAt: new Date().toISOString(),
    settings: db.data.settings,
    commandOverrides: db.data.commandOverrides,
    sudo: db.data.sudo,
    banned: db.data.banned,
    apis: Object.fromEntries(Object.entries(db.data.apis).map(([k, v]) => [k, { ...v, apiKey: "" }])) // never export real keys
  };
  await addLog("backup", "Configuration backup created and downloaded");
  res.setHeader("Content-Disposition", `attachment; filename=king-veedour-md-backup-${Date.now()}.json`);
  res.json(safeBackup);
});

router.post("/restore", async (req, res) => {
  const backup = req.body;
  if (!backup?.settings) return res.status(400).json({ error: "Invalid backup file" });
  db.data.settings = { ...db.data.settings, ...backup.settings };
  db.data.commandOverrides = { ...db.data.commandOverrides, ...(backup.commandOverrides || {}) };
  db.data.sudo = backup.sudo || db.data.sudo;
  db.data.banned = backup.banned || db.data.banned;
  await db.write();
  await addLog("backup", "Configuration restored from backup file");
  res.json({ success: true });
});

module.exports = router;
