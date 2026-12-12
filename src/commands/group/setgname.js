module.exports = {
  name: "setgname",
  aliases: ["setgroupname"],
  category: "group",
  description: "Rename the group — bot must be admin",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const name = ctx.args.join(" ");
    if (!name) return ctx.reply("Usage: .setgname <new name>");
    try {
      await ctx.sock.groupUpdateSubject(ctx.chatId, name);
      await ctx.reply("✅ Group name updated");
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
