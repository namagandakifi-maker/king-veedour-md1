// PM2 process config - used only for the "real VPS" deployment path.
// Not needed on Railway/Render, which manage the process themselves.
module.exports = {
  apps: [
    {
      name: 'king-veedour-md',
      script: 'src/server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '400M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
