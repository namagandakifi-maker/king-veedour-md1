const express = require("express");
const jwt = require("jsonwebtoken");
const { JWT_SECRET } = require("../../middleware/auth");
const { addLog } = require("../../db/database");

const router = express.Router();

router.post("/login", async (req, res) => {
  const { password, pin } = req.body;
  const validPassword = process.env.DASHBOARD_PASSWORD || "sa252009";
  const validPin = process.env.DASHBOARD_PIN || "2000";

  if (password !== validPassword && pin !== validPin) {
    await addLog("security", `Failed login attempt from ${req.ip}`);
    return res.status(401).json({ error: "Invalid password or PIN" });
  }

  const token = jwt.sign({ owner: true }, JWT_SECRET, { expiresIn: "7d" });
  res.cookie("kvm_token", token, { httpOnly: true, sameSite: "lax", maxAge: 7 * 24 * 60 * 60 * 1000 });
  await addLog("security", "Owner logged in to dashboard");
  res.json({ success: true, token });
});

router.post("/logout", (req, res) => {
  res.clearCookie("kvm_token");
  res.json({ success: true });
});

module.exports = router;
