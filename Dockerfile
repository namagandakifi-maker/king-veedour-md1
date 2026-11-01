cat > ~/king-veedour-md/Dockerfile << 'EOF'
# King Veedour MD - production image
FROM node:20-bookworm-slim

# python3/make/g++ let better-sqlite3 compile its native binding on install.
# git is required because some of Baileys' own dependencies are fetched
# directly from git repositories, not the npm registry.
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ git ca-certificates \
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
EOF
