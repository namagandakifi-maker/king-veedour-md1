module.exports = {
  name: "sudolist",
  aliases: [],
  category: "owner",
  description: "List all sudo/co-owner numbers",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const list = ctx.db.data.sudo;
    await ctx.reply(list.length ? `👑 Sudo users:\n${list.map((n) => `• ${n}`).join("\n")}` : "No sudo users added yet");
  }
};
