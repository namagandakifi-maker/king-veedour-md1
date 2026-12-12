module.exports = {
  name: "runtime",
  aliases: ["uptime"],
  category: "general",
  description: "Show how long the server process has been running",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const sec = process.uptime();
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    await ctx.reply(`⏱️ Server runtime: ${h}h ${m}m ${s}s`);
  }
};
