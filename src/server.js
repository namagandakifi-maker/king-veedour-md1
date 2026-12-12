import "dotenv/config";
import express from "express";
import session from "express-session";
import bcrypt from "bcryptjs";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { startBot, requestPairingCode, getBotStatus, setBotCallbacks, setBotMode, logoutBot } from "./bot.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const app = express();
const PORT = Number(process.env.PORT || 3000);
const logs = [];
const uploadDir = path.join(ROOT, "public", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => cb(null, `bot-picture-${Date.now()}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype))
});

if (!process.env.SESSION_SECRET || !process.env.OWNER_PASSWORD_HASH) {
  console.error("Set SESSION_SECRET and OWNER_PASSWORD_HASH in .env before starting.");
  process.exit(1);
}

app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));
app.use(session({
  name: "king.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(ROOT, "public")));
app.use((req, res, next) => {
  if (req.path.startsWith("/api/") && req.method !== "GET") {
    const origin = req.get("origin");
    if (origin && origin !== `${req.protocol}://${req.get("host")}`) return res.status(403).json({ error: "Cross-origin request blocked." });
  }
  next();
});

function requireOwner(req, res, next) {
  if (req.session?.owner === true) return next();
  return res.status(401).json({ error: "Please sign in first." });
}
function addLog(entry) {
  logs.unshift(entry);
  if (logs.length > 100) logs.pop();
}
setBotCallbacks({ onLog: addLog });

app.post("/api/login", async (req, res) => {
  const password = String(req.body?.password || "");
  const ok = await bcrypt.compare(password, process.env.OWNER_PASSWORD_HASH);
  if (!ok) return res.status(401).json({ error: "Incorrect password." });
  req.session.owner = true;
  res.json({ ok: true });
});
app.post("/api/logout", requireOwner, (req, res) => req.session.destroy(() => res.json({ ok: true })));
app.get("/api/me", (req, res) => res.json({ authenticated: req.session?.owner === true }));
app.get("/api/status", requireOwner, (_req, res) => res.json({ ...getBotStatus(), logs }));
app.post("/api/pair", requireOwner, async (req, res) => {
  try {
    const phone = String(req.body?.phone || "").replace(/\D/g, "");
    const code = await requestPairingCode(phone);
    res.json({ code: code.match(/.{1,4}/g)?.join("-") || code });
  } catch (error) { res.status(400).json({ error: error.message }); }
});
app.post("/api/start", requireOwner, async (_req, res) => {
  try { await startBot(); res.json({ ok: true, status: getBotStatus() }); }
  catch (error) { res.status(500).json({ error: error.message }); }
});
app.post("/api/mode", requireOwner, (req, res) => {
  const mode = setBotMode(req.body?.mode);
  res.json({ mode });
});
app.post("/api/upload-picture", requireOwner, upload.single("picture"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Upload a JPG, PNG or WEBP image (max 5 MB)." });
  res.json({ url: `/uploads/${req.file.filename}` });
});
app.get("/api/picture", requireOwner, (_req, res) => {
  const dir = uploadDir;
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.startsWith("bot-picture-")).sort().reverse() : [];
  res.json({ url: files[0] ? `/uploads/${files[0]}` : null });
});
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "KING VEEDOUR MD dashboard" }));

app.listen(PORT, () => {
  console.log(`KING VEEDOUR MD dashboard running at http://localhost:${PORT}`);
  addLog({ time: new Date().toISOString(), message: "Dashboard server started." });
});
