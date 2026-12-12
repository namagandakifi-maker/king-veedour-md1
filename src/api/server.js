const express = require("express");
const cors = require("cors");
const path = require("path");
const cookieParser = require("cookie-parser");

function createServer() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "10mb" }));
  app.use(cookieParser());

  // Public static dashboard/pairing frontend
  app.use(express.static(path.join(__dirname, "../../public")));

  app.use("/api/auth", require("./routes/auth"));
  app.use("/api/dashboard", require("./routes/dashboard"));
  app.use("/api/pairing", require("./routes/pairing"));
  app.use("/api/commands", require("./routes/commands"));
  app.use("/api/settings", require("./routes/settings"));
  app.use("/api/apis", require("./routes/apis"));
  app.use("/api/logs", require("./routes/logs"));
  app.use("/api/server", require("./routes/server"));
  app.use("/api/backup", require("./routes/backup"));

  // top-level health endpoint (also mirrored at /api/health for the spec's requested path)
  app.get("/api/health", (req, res) => res.json({ status: "ok", timestamp: new Date().toISOString() }));

  app.get("/pair", (req, res) => res.sendFile(path.join(__dirname, "../../public/pair.html")));
  app.get("/", (req, res) => res.sendFile(path.join(__dirname, "../../public/index.html")));

  return app;
}

module.exports = createServer;
