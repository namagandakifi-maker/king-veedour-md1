module.exports = {
  name: "autoread",
  aliases: [],
  category: "security",
  description: "Toggle automatically marking incoming messages as read",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .autoread on | .autoread off");
    ctx.db.data.settings.autoRead = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Auto-read is now ${state.toUpperCase()}`);
  }
};
