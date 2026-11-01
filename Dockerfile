# King Veedour MD - production image
FROM node:20-bookworm-slim

# better-sqlite3 needs build tools to compile its native binding on install
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY . .

RUN mkdir -p data sessions backups logs

ENV NODE_ENV=production
EXPOSE 3000

# Railway/Render set PORT automatically; default to 3000 for local/VPS use.
CMD ["node", "src/server.js"]
