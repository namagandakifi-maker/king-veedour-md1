module.exports = {
  name: "timestamp",
  aliases: ["time"],
  category: "utility",
  description: "Show the current server time and Unix timestamp",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const now = new Date();
    await ctx.reply(`🕐 ${now.toLocaleString("en-NG", { timeZone: ctx.db.data.settings.timezone })}\nUnix: ${Math.floor(now.getTime() / 1000)}`);
  }
};
