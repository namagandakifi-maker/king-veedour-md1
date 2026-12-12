module.exports = {
  name: "antilink",
  aliases: [],
  category: "security",
  description: "Toggle automatic deletion of links sent by non-admins in this group",
  permission: "admin",
  groupOnly: true,
  cooldown: 3,
  handler: async (ctx) => {
    const state = ctx.args[0]?.toLowerCase();
    if (!["on", "off"].includes(state)) return ctx.reply("Usage: .antilink on | .antilink off");
    ctx.db.data.settings.antilink = state === "on";
    await ctx.db.write();
    await ctx.reply(`✅ Anti-link is now ${state.toUpperCase()}`);
  }
};
