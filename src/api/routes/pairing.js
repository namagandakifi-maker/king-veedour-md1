const express = require("express");
const whatsapp = require("../../whatsapp/connection");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();

// Pairing is the one flow normal visitors (not just the owner) are allowed to use,
// per the spec: "Normal visitors should only have access to pair the bot to their WhatsApp"
router.post("/request", async (req, res) => {
  const { phoneNumber } = req.body;
  if (!phoneNumber) return res.status(400).json({ error: "phoneNumber is required" });
  try {
    const code = await whatsapp.requestPairingCode(phoneNumber);
    res.json({ success: true, code });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/status", (req, res) => {
  res.json({ status: whatsapp.status, code: whatsapp.pairingCode });
});

router.post("/logout", requireAuth, async (req, res) => {
  await whatsapp.logout();
  res.json({ success: true });
});

module.exports = router;
