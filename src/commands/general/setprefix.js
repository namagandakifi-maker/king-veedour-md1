module.exports = {
  name: "setprefix",
  aliases: [],
  category: "general",
  description: "Change the bot's command prefix (owner only)",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const newPrefix = ctx.args[0];
    if (!newPrefix || newPrefix.length > 3) return ctx.reply("Usage: .setprefix <symbol>  (max 3 characters)");
    ctx.db.data.settings.prefix = newPrefix;
    await ctx.db.write();
    await ctx.reply(`✅ Prefix changed to: ${newPrefix}`);
  }
};
