module.exports = {
  name: "banlist",
  aliases: [],
  category: "owner",
  description: "List all users blocked from using the bot",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const list = ctx.db.data.banned;
    await ctx.reply(list.length ? `🚫 Blocked users:\n${list.map((n) => `• ${n}`).join("\n")}` : "No users blocked");
  }
};
