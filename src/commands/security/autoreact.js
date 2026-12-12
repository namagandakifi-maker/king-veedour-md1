module.exports = {
  name: "autoreact",
  aliases: [],
  category: "security",
  description: "Toggle automatic emoji reactions to messages (default ⚡)",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .autoreact on | .autoreact off");
    ctx.db.data.settings.autoReact = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Auto-react is now ${state.toUpperCase()}`);
  }
};
