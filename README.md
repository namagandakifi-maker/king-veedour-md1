# 👑 King Veedour MD — v4.0.0

A real, working WhatsApp bot with phone-number pairing, a web dashboard, and a plugin-based command system.

**Owner:** Saeed M Lawal
**Built with:** Node.js, Express, Baileys (@whiskeysockets/baileys)

---

## ⚠️ Important — read before deploying

This is real, working source code — not a mockup. But I could not run `npm install` or boot-test
it inside the sandbox I built it in (no network access to the npm registry from that environment).
Every file passed Node's syntax checker, and the architecture/logic is complete and real, but
**you are the one who will see it actually run for the first time**, during the steps below.
If something breaks during your first run, that's normal for a first deploy — check the Logs
section of the dashboard or your host's logs, and fix forward.

What's real and working in this codebase:
- Real Baileys WhatsApp connection with phone-number pairing (no fake codes — it calls
  `sock.requestPairingCode()` and shows exactly what WhatsApp returns)
- 103 real commands with real handlers across 10 categories (general, owner, group, security,
  media, downloader, ai, fun, games, utility)
- A plugin system — drop a new file in `src/commands/<category>/` and it's live on restart, or
  add one from the dashboard's Command Manager without restarting
- A real dashboard reading live data (CPU/RAM/uptime via Node's `os` module, real command counts,
  real logs) — no hardcoded fake stats
- Persistent JSON-file storage (`data/db.json`) for settings, commands, logs — survives restarts
- Password/PIN-protected dashboard; public pairing page for linking a WhatsApp number

What is **not** included, on purpose:
- Any "hijack group" or "kill group" command (seizing admin without authorization / crashing a
  group) — these are attacks on WhatsApp and its users, not bot features
- A "bugs" command category or any crash/flood/spam-bomb tooling
- Adult-content commands
- 2,000+ settings or several thousand commands — see the note below on why

### A note on the numbers

You asked for 300+ commands and 2,000+ settings. This build ships **103 real, working commands**
across 10 categories, plus an architecture built so the count grows honestly over time — every
future version can add more real commands without rewriting anything. I didn't pad the count with
duplicates or stub commands, because a command that doesn't actually work isn't a command, it's a
broken promise. Likewise, the settings system is **fully dynamic** (you can add as many settings
as you genuinely need from the dashboard), but it ships with the ~30 settings that actually control
real behavior, not 2,000 placeholder fields.

---

## 📁 Project structure

```
king-veedour-md/
├── src/
│   ├── index.js              # Entry point
│   ├── whatsapp/              # Baileys connection + message dispatcher
│   ├── commands/               # Plugin commands, organized by category
│   │   ├── general/ owner/ group/ security/ media/
│   │   └── downloader/ ai/ fun/ games/ utility/
│   ├── api/                   # Express REST API + dashboard routes
│   ├── db/                    # Persistent JSON-file database
│   └── middleware/             # Auth middleware
├── public/                    # Dashboard + pairing page frontend
├── data/                      # Created at runtime: sessions, db.json, logs (gitignored)
├── .env.example               # Copy to .env and fill in real values
└── ecosystem.config.js        # PM2 config (for VPS deployment)
```

---

## 🧪 Step 1 — Run it locally first (recommended)

Before deploying anywhere, run it on your own machine once so you can see pairing and the
dashboard work end-to-end.

```bash
# 1. Install Node.js 20+ if you don't have it: https://nodejs.org
node -v   # should print v20.x or higher

# 2. Install dependencies
cd king-veedour-md
npm install

# 3. Create your real environment file
cp .env.example .env
# Open .env and set at minimum:
#   OWNER_NUMBER=234XXXXXXXXXX   (your real WhatsApp number, no +)
#   DASHBOARD_PASSWORD=sa252009  (change this to something only you know)
#   SESSION_SECRET / JWT_SECRET  (any long random string)

# 4. Start it
npm start
```

You should see `King Veedour MD dashboard + API running on port 3000` in the terminal.

Open **http://localhost:3000** → log in with your password/PIN → go to **WhatsApp** → open
**http://localhost:3000/pair** → enter your WhatsApp number → you'll get a real 8-digit pairing
code → in WhatsApp: **Settings → Linked Devices → Link a Device → Link with phone number
instead** → enter the code. The dashboard's WhatsApp status should flip to **Connected** within
a few seconds.

Once connected, message yourself or a test group with `.ping` — you should get a real reply.

If anything fails here, the terminal output and the dashboard's Logs page will tell you exactly
what broke (missing package, bad .env value, etc.) — fix that before deploying.

---

## 🚀 Step 2 — Push to GitHub

```bash
cd king-veedour-md
git init
git add .
git commit -m "King Veedour MD v4.0.0"
git branch -M main
git remote add origin https://github.com/<your-username>/king-veedour-md.git
git push -u origin main
```

(`.env` and `data/` are already in `.gitignore` — your real credentials never get pushed.)

Create the repo on GitHub first at https://github.com/new if you haven't.

---

## ☁️ Step 3 — Deploy to Render

1. Go to https://render.com and sign in (GitHub login is easiest).
2. **New +** → **Web Service** → connect your `king-veedour-md` GitHub repo.
3. Settings:
   - **Name:** `king-veedour-md` (this becomes part of your URL)
   - **Region:** closest to you
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free is fine to start; upgrade later if it sleeps too often
4. **Add a persistent disk** (Render dashboard → your service → Disks → Add Disk):
   - **Mount path:** `/opt/render/project/src/data`
   - **Size:** 1 GB is plenty
   - This is what makes your WhatsApp session, settings, and logs survive restarts/redeploys.
     Without this, Render's filesystem resets on every deploy and you'd have to re-pair every time.
5. **Environment variables** (Render dashboard → your service → Environment): add every variable
   from your `.env` file, with real values:
   - `PORT` → leave unset (Render sets this automatically)
   - `OWNER_NUMBER`, `DASHBOARD_PASSWORD`, `DASHBOARD_PIN`, `SESSION_SECRET`, `JWT_SECRET`,
     `BOT_NAME`, `BOT_PREFIX`, `BOT_VERSION`
   - `SESSION_DIR` → `./data/auth`
   - `DB_FILE` → `./data/db.json`
   - `PUBLIC_URL` → `https://king-veedour-md.onrender.com` (update once Render gives you the
     real URL — it follows the pattern `https://<service-name>.onrender.com`)
   - Any AI/Weather/Remove.bg API keys you want active immediately (optional — you can also add
     these later from the dashboard's API Manager)
6. Click **Create Web Service**. Render will install dependencies and start the app. Watch the
   **Logs** tab in Render — you're looking for `dashboard + API running on port...`.
7. Once it's live, your real URLs are:
   - **Dashboard:** `https://king-veedour-md.onrender.com`
   - **Pairing:** `https://king-veedour-md.onrender.com/pair`
   - **API:** `https://king-veedour-md.onrender.com/api`
   - **Health:** `https://king-veedour-md.onrender.com/api/health`
   (replace `king-veedour-md` with whatever service name you actually chose)
8. Go to the dashboard URL, log in, go to `/pair`, and pair your WhatsApp number — same flow as
   local testing, now on a real public URL.

**Free-tier note:** Render's free web services sleep after inactivity and spin back up on the
next request (with a ~30-60s delay). Your WhatsApp session persists (thanks to the disk), but if
you want the bot always instantly responsive, upgrade to a paid instance type later — no code
changes needed.

---

## 🖥️ Alternative: deploy to your own VPS (Ubuntu)

If you'd rather run this on a VPS instead of Render:

```bash
# On the VPS:
sudo apt update && sudo apt install -y nodejs npm nginx
sudo npm install -g pm2

git clone https://github.com/<your-username>/king-veedour-md.git
cd king-veedour-md
npm install
cp .env.example .env
nano .env   # fill in real values

pm2 start ecosystem.config.js
pm2 save
pm2 startup   # follow the printed command to enable auto-start on reboot
```

Then configure Nginx as a reverse proxy to port 3000 and get HTTPS with Certbot
(`sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx`) so your dashboard and
pairing page are served over a real `https://yourdomain.com` URL.

---

## 🔑 Dashboard access

- **URL:** your deployed dashboard URL (root `/`)
- **Password:** whatever you set as `DASHBOARD_PASSWORD` (default in `.env.example` is `sa252009` — change it)
- **PIN:** whatever you set as `DASHBOARD_PIN` (default `2000` — change it)

Only the owner (whoever has the password/PIN) can start/stop/restart, change settings, manage
commands, view logs, and manage backups. The public `/pair` page only lets a visitor pair a
WhatsApp number — nothing else.

---

## ➕ Growing your command count over time

Two ways to add commands as you build out future versions:

1. **From the dashboard** (Commands tab → "Add Custom Command") — good for simple text-reply
   commands, no code needed.
2. **As a real plugin file** — create `src/commands/<category>/<name>.js` following the pattern
   of any existing file (see `src/commands/fun/dice.js` for the simplest example), restart the
   bot, and it's loaded automatically. This is how you add commands with real logic (API calls,
   media processing, etc.).

Bump `BOT_VERSION` in `.env` (and `version` in `package.json`) each time you ship a new set —
that's what shows as the version in `.botinfo` and `.alive`.

---

## 💾 Backups

Dashboard → Backup → **Download Backup** gives you a JSON file of your settings, command
overrides, sudo/ban lists — safe to store anywhere. It deliberately **never includes your raw
WhatsApp session credentials**, so losing it can't expose your WhatsApp account. Restore it on
the same page if you ever need to roll back.

Your actual WhatsApp session lives in `data/auth/` — that's what persistent storage (the Render
disk, or your VPS filesystem) protects. Losing that means re-pairing, not losing your bot's config.

---

## 🩺 If something doesn't work

- Dashboard → **Server** tab → Refresh Status, check CPU/RAM/uptime are real numbers
- Dashboard → **Logs** tab → search for `error` or `failed`
- `/api/health` → should return `{"status":"ok",...}` — if it doesn't load at all, your host's
  build/start failed; check the host's own log console
- WhatsApp stuck on "Pairing Required" → request a fresh code from `/pair`, codes expire after a
  short time
- WhatsApp shows "Logged Out" → open `/pair` again and re-link; this happens if you unlink the
  device from WhatsApp's own Linked Devices screen
