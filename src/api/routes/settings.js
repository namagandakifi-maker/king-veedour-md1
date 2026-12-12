const express = require("express");
const multer = require("multer");
const { db, addLog } = require("../../db/database");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get("/", (req, res) => {
  res.json(db.data.settings);
});

router.patch("/", async (req, res) => {
  db.data.settings = { ...db.data.settings, ...req.body };
  await db.write();
  await addLog("settings", `Settings updated: ${Object.keys(req.body).join(", ")}`);
  res.json({ success: true, settings: db.data.settings });
});

// Bot picture upload — shown at the top of .menu
router.post("/picture", upload.single("picture"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
  db.data.settings.botPicture = base64;
  await db.write();
  await addLog("settings", "Bot picture updated via dashboard");
  res.json({ success: true });
});

module.exports = router;
