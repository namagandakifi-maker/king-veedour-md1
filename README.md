# 👑 King Veedour MD

A real, self-hosted WhatsApp bot with phone-number web pairing, a full admin
dashboard, a database-backed command manager, auto-features, AI integration,
logs, backups, and passkey-only owner authentication.

**What's deliberately NOT in here:** anything to seize admin rights in a
group without being granted them, or to disrupt/"crash" a group. Every
group-management command uses the real WhatsApp API and reports honestly
when WhatsApp rejects an action.

---

## 1. What you're getting

- **Backend:** Node.js + Express + Baileys (real WhatsApp Web protocol)
- **Database:** SQLite (`better-sqlite3`) — a real file on disk, not memory
- **Auth:** WebAuthn/passkeys only. No password exists anywhere in this system.
- **Dashboard:** black/gold/green themed, all 15 core sections, responsive
- **Pairing:** real phone-number pairing codes from Baileys, never invented
- **Commands:** ~40 real, working handlers across General/Owner/Group/Admin/
  Moderation/Media/Sticker/Fun/Games/Utility/AI/Downloader/Search, managed
  from the dashboard (add/edit/delete/enable/disable/search/filter)
- **Auto features:** auto-reply, auto-react, auto-read, auto-typing,
  welcome/goodbye, anti-link — each DB-backed and toggled from the dashboard
- **AI/API Manager:** bring your own key (OpenAI-compatible by default);
  keys are stored server-side only, never sent to the frontend
- **Logs, backups, diagnostics, server stats** — all reading real data

## 2. What I could not do myself

I don't have the ability to create a hosting account, VPS, or domain on your
behalf — no payment method, no way to click through a provider's signup
flow. Deployment needs **you** to click "Deploy" once on a host of your
choice. Below is the fastest path (Railway, ~10 minutes, free tier, no
VPS admin work).

---

## 3. Deploy to Railway (recommended — no VPS needed)

1. Create a free account at **railway.app** (GitHub sign-in is fastest).
2. Push this project to a GitHub repo (or use Railway's "Deploy from local
   directory" via their CLI — `npm i -g @railway/cli && railway up`).
3. In Railway: **New Project → Deploy from GitHub repo** → pick this repo.
   Railway detects the `Dockerfile` automatically.
4. **Add persistent storage** (critical — without this, WhatsApp pairing
   and all settings reset on every redeploy):
   - In your service → **Volumes** → create 3 volumes:
     - Mount path `/app/data`
     - Mount path `/app/sessions`
     - Mount path `/app/backups`
5. **Environment variables** (Service → Variables):
   - `NODE_ENV=production`
   - `WEBAUTHN_RP_ID=<your-service>.up.railway.app` (or your custom domain,
     no `https://`, no path)
   - `WEBAUTHN_ORIGIN=https://<your-service>.up.railway.app`
6. Click **Deploy**. Railway builds the Docker image and starts it.
7. Open **Service → Settings → Networking → Generate Domain** to get your
   real `https://xxxx.up.railway.app` URL.
8. Open that URL. **Before doing anything else, check the deploy logs**
   (Service → Deployments → View Logs) for a block that looks like:
   ```
   >>> NO OWNER DEVICE REGISTERED YET <<<
   <one-time setup token>
   ```
   Paste that token into the dashboard's first-time setup screen to
   register your passkey (Face ID / fingerprint / Windows Hello / security
   key) and claim ownership. This token is never sent anywhere except your
   own Railway logs — only someone with access to your Railway project can
   see it.
9. Go to **Dashboard → WhatsApp / Web Pairing**, enter your WhatsApp number,
   get the real pairing code, and link it from WhatsApp → Linked Devices →
   Link with phone number.

Your final URLs (replace with your actual Railway domain):
```
Dashboard: https://<your-service>.up.railway.app
Pairing:   https://<your-service>.up.railway.app/pair
API:       https://<your-service>.up.railway.app/api
Health:    https://<your-service>.up.railway.app/api/health
```

### Render (alternative)
Same steps, using Render's "New Web Service → Docker" flow and Render
**Disks** instead of Railway Volumes (mount at `/app/data`, `/app/sessions`,
`/app/backups`). Set the same env vars.

### A real VPS (full control, more manual work)
```bash
# On a fresh Ubuntu VPS:
sudo apt update && sudo apt install -y nodejs npm nginx
sudo npm i -g pm2
git clone <your-repo-url> king-veedour-md && cd king-veedour-md
npm install
cp .env.example .env   # edit WEBAUTHN_RP_ID / WEBAUTHN_ORIGIN to your domain
pm2 start ecosystem.config.js
pm2 save && pm2 startup   # auto-restart on reboot
```
Then configure Nginx as a reverse proxy to `localhost:3000` and run
`sudo certbot --nginx` for free HTTPS. PM2 handles crash/reboot restarts.

---

## 4. Local testing (before you deploy)

```bash
npm install
npm start
```
Open `http://localhost:3000`. The one-time setup token prints to your
terminal. WebAuthn works on `localhost` without HTTPS for local testing.

---

## 5. Security notes

- No password exists anywhere in this codebase. Owner sign-in is a real
  WebAuthn ceremony (`@simplewebauthn/server`).
- Every `/api/*` route except `/api/health`, `/api/auth/*`, and the public
  pairing status check requires a valid owner session cookie
  (httpOnly, `SameSite=Strict`, secure in production).
- API keys (AI/downloader/search) are stored server-side in SQLite and are
  **never** returned to the frontend — the dashboard only ever sees `••••••••`.
- Rate limiting is applied to `/api/auth/*` and all `/api/*` routes.
- Backups never include your WhatsApp session credentials or raw API keys.

## 6. Adding more commands

Dashboard → Commands → **+ Add Command**, pick one of the already-registered
handler functions from the dropdown, set its name/category/permission/scope.
To add genuinely new behavior (a new handler function), add a file under
`src/commands/handlers/`, call `registerHandler('yourkey.name', async (ctx) => {...})`,
require it from `src/commands/loadHandlers.js`, redeploy — it then appears
in the dropdown.

## 7. Project structure

```
src/
  db/database.js         SQLite schema + settings/logs helpers
  auth/webauthn.js        Passkey registration/login ceremonies
  middleware/auth.js       Session-gate for /api routes
  whatsapp/bot.js           Baileys connection, pairing, reconnect
  commands/                 Command registry + handler modules + seed data
  automation/engine.js       Auto-reply/react/read/typing/welcome/antilink
  api/apiManager.js           AI/downloader/search API config storage
  routes/                      Express routers (auth.js, dashboard.js)
  server.js                     App entrypoint
public/
  dashboard/                 Dashboard SPA (vanilla JS, black/gold/green)
  pair/                        Dedicated web pairing page
```
