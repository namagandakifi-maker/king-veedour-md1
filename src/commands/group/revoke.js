module.exports = {
  name: "revoke",
  aliases: ["grouplink"],
  category: "group",
  description: "Reset the group invite link (or fetch it with .revoke get)",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    try {
      if (ctx.args[0] === "get") {
        const code = await ctx.sock.groupInviteCode(ctx.chatId);
        return ctx.reply(`🔗 https://chat.whatsapp.com/${code}`);
      }
      const code = await ctx.sock.groupRevokeInvite(ctx.chatId);
      await ctx.reply(`✅ Invite link reset: https://chat.whatsapp.com/${code}`);
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
