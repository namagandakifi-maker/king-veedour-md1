module.exports = {
  name: "mute",
  aliases: ["lockgroup"],
  category: "group",
  description: "Restrict the group so only admins can send messages",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    try {
      await ctx.sock.groupSettingUpdate(ctx.chatId, "announcement");
      await ctx.reply("🔒 Group locked — only admins can message now");
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
