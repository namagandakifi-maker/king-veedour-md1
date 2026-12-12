module.exports = {
  name: "mode",
  aliases: ["public", "private"],
  category: "general",
  description: "Switch bot between public and private (owner-only) mode",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const target = ctx.args[0]?.toLowerCase();
    if (!["public", "private"].includes(target)) return ctx.reply("Usage: .mode public | .mode private");
    ctx.db.data.settings.mode = target;
    await ctx.db.write();
    await ctx.reply(`✅ Bot mode set to: ${target}`);
  }
};
