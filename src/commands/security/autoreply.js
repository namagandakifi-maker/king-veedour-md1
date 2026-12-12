module.exports = {
  name: "autoreply",
  aliases: [],
  category: "security",
  description: "Toggle automatic replies to direct messages",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .autoreply on | .autoreply off");
    ctx.db.data.settings.autoReply = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Auto-reply is now ${state.toUpperCase()}`);
  }
};
