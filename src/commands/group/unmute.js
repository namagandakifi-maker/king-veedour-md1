module.exports = {
  name: "unmute",
  aliases: ["unlockgroup"],
  category: "group",
  description: "Allow all members to send messages again",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    try {
      await ctx.sock.groupSettingUpdate(ctx.chatId, "not_announcement");
      await ctx.reply("🔓 Group unlocked — everyone can message now");
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
