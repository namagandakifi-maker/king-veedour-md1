/**
 * Persistent JSON-file database — self-contained, no external DB dependency.
 * Survives restarts. Usage mirrors lowdb's API (db.data / db.write()) so it's
 * a drop-in swap for a real database (Postgres, etc.) later without touching
 * the rest of the app — everything else only calls db.data.* and db.write().
 */
const path = require("path");
const fs = require("fs");

const DB_FILE = process.env.DB_FILE || path.join(__dirname, "../../data/db.json");

const dir = path.dirname(DB_FILE);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const defaultData = {
  settings: {
    botName: process.env.BOT_NAME || "King Veedour MD",
    ownerName: process.env.OWNER_NAME || "Saeed M Lawal",
    ownerNumber: process.env.OWNER_NUMBER || "",
    prefix: process.env.BOT_PREFIX || ".",
    language: "en",
    timezone: "Africa/Lagos",
    menuStyle: "default",
    botPicture: null, // base64 or URL, set via dashboard upload
    statusText: "King Veedour MD — Fast, Stable, Powerful",
    version: process.env.BOT_VERSION || "4.0.0",
    autoReply: false,
    autoReact: false,
    autoReactEmoji: "⚡",
    autoTyping: false,
    autoRead: false,
    welcomeEnabled: true,
    welcomeMessage: "Welcome @user to the group! 🎉",
    goodbyeEnabled: true,
    goodbyeMessage: "Goodbye @user, we'll miss you 👋",
    antilink: false,
    antispam: false,
    antiCall: false,
    mode: "public", // public | private
    logging: true
  },
  apis: {
    ai: { name: "AI Provider", provider: process.env.AI_PROVIDER || "openai", endpoint: process.env.AI_API_ENDPOINT || "", apiKey: process.env.AI_API_KEY || "", model: process.env.AI_MODEL || "gpt-4o-mini", enabled: !!process.env.AI_API_KEY, timeout: 20000 },
    weather: { name: "Weather API", endpoint: "https://api.openweathermap.org/data/2.5/weather", apiKey: process.env.WEATHER_API_KEY || "", enabled: !!process.env.WEATHER_API_KEY, timeout: 10000 },
    removebg: { name: "Remove.bg", endpoint: "https://api.remove.bg/v1.0/removebg", apiKey: process.env.REMOVEBG_API_KEY || "", enabled: !!process.env.REMOVEBG_API_KEY, timeout: 15000 }
  },
  commandOverrides: {}, // { commandName: { enabled, cooldown, permission, groupOnly, privateOnly } }
  sudo: [], // array of phone numbers with elevated permissions
  banned: [], // array of banned user numbers (bot ignores them)
  logs: [], // { ts, type, message }
  pairing: { status: "disconnected", lastConnection: null, lastError: null },
  stats: { commandsExecuted: 0, messagesSeen: 0 }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

class JsonDb {
  constructor(file) {
    this.file = file;
    this.data = null;
    this._writing = Promise.resolve();
  }

  read() {
    if (fs.existsSync(this.file)) {
      try {
        this.data = JSON.parse(fs.readFileSync(this.file, "utf8"));
      } catch {
        this.data = deepClone(defaultData);
      }
    } else {
      this.data = deepClone(defaultData);
    }
  }

  write() {
    // serialize writes so concurrent calls don't corrupt the file
    this._writing = this._writing.then(
      () =>
        new Promise((resolve, reject) => {
          fs.writeFile(this.file, JSON.stringify(this.data, null, 2), (err) => (err ? reject(err) : resolve()));
        })
    );
    return this._writing;
  }
}

const db = new JsonDb(DB_FILE);

async function initDb() {
  db.read();
  db.data ||= deepClone(defaultData);
  // merge in any new default keys added by later versions, without wiping user data
  db.data.settings = { ...defaultData.settings, ...db.data.settings };
  db.data.apis = { ...defaultData.apis, ...db.data.apis };
  for (const k of Object.keys(defaultData.apis)) {
    db.data.apis[k] = { ...defaultData.apis[k], ...db.data.apis[k] };
  }
  db.data.commandOverrides ||= {};
  db.data.sudo ||= [];
  db.data.banned ||= [];
  db.data.logs ||= [];
  db.data.pairing ||= deepClone(defaultData.pairing);
  db.data.stats ||= deepClone(defaultData.stats);
  await db.write();
  return db;
}

async function addLog(type, message) {
  db.data.logs.unshift({ ts: new Date().toISOString(), type, message });
  if (db.data.logs.length > 2000) db.data.logs.length = 2000; // cap log growth
  await db.write();
}

module.exports = { db, initDb, addLog, DB_FILE };
