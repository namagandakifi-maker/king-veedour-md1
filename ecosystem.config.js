// PM2 process manager config.
// Use this when deploying to a VPS (not needed on Render, which manages the process itself).
// Start with: pm2 start ecosystem.config.js
module.exports = {
  apps: [
    {
      name: "king-veedour-md",
      script: "src/index.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "400M",
      restart_delay: 3000,
      env: {
        NODE_ENV: "production"
      }
    }
  ]
};
