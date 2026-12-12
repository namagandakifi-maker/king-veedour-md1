module.exports = {
  name: "setgdesc",
  aliases: ["setgroupdesc"],
  category: "group",
  description: "Set the group description — bot must be admin",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const desc = ctx.args.join(" ");
    if (!desc) return ctx.reply("Usage: .setgdesc <new description>");
    try {
      await ctx.sock.groupUpdateDescription(ctx.chatId, desc);
      await ctx.reply("✅ Group description updated");
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
