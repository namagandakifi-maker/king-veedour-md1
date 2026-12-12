module.exports = {
  name: "antispam",
  aliases: [],
  category: "security",
  description: "Toggle spam-message filtering in this group",
  permission: "admin",
  groupOnly: true,
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .antispam on | .antispam off");
    ctx.db.data.settings.antispam = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Anti-spam is now ${state.toUpperCase()}`);
  }
};
