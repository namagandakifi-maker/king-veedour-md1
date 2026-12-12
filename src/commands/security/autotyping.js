module.exports = {
  name: "autotyping",
  aliases: [],
  category: "security",
  description: "Toggle the 'typing...' indicator before the bot replies",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .autotyping on | .autotyping off");
    ctx.db.data.settings.autoTyping = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Auto-typing is now ${state.toUpperCase()}`);
  }
};
