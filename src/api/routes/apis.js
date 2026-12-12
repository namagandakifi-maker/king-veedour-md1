const express = require("express");
const { db, addLog } = require("../../db/database");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  // never send raw API keys back to the frontend — mask them
  const masked = {};
  for (const [key, val] of Object.entries(db.data.apis)) {
    masked[key] = { ...val, apiKey: val.apiKey ? "••••••••" + val.apiKey.slice(-4) : "" };
  }
  res.json(masked);
});

router.patch("/:id", async (req, res) => {
  const { id } = req.params;
  if (!db.data.apis[id]) return res.status(404).json({ error: "Unknown API" });
  const { apiKey, ...rest } = req.body;
  db.data.apis[id] = { ...db.data.apis[id], ...rest };
  if (apiKey && !apiKey.startsWith("••••")) db.data.apis[id].apiKey = apiKey; // only overwrite if a real new key was sent
  db.data.apis[id].enabled = !!db.data.apis[id].apiKey;
  await db.write();
  await addLog("api", `${id} API configuration updated`);
  res.json({ success: true });
});

module.exports = router;
