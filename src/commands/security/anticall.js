module.exports = {
  name: "anticall",
  aliases: [],
  category: "security",
  description: "Toggle automatically rejecting incoming WhatsApp calls to the bot",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .anticall on | .anticall off");
    ctx.db.data.settings.antiCall = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Anti-call is now ${state.toUpperCase()}`);
  }
};
