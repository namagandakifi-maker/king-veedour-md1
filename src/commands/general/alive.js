function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

module.exports = {
  name: "alive",
  aliases: [],
  category: "general",
  description: "Show that the bot is alive and running",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const whatsapp = require("../../whatsapp/connection");
    const s = ctx.db.data.settings;
    await ctx.reply(
      `╭─〔 👑 ${s.botName} 〕─╮\n` +
      `│ ✅ I'm alive and running!\n` +
      `│ ⏱️ Uptime: ${formatUptime(whatsapp.getUptimeMs())}\n` +
      `│ 🔖 Version: ${s.version}\n` +
      `│ 🔤 Prefix: ${s.prefix}\n` +
      `╰─〔 FAST • STABLE • POWERFUL 〕─╯`
    );
  }
};
