module.exports = {
  name: "kick",
  aliases: ["remove"],
  category: "group",
  description: "Remove a member from the group (reply to or mention them) — bot must be admin",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedParticipant = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
    const target = mentioned || quotedParticipant;
    if (!target) return ctx.reply("Mention or reply to the member you want to remove");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], "remove");
      await ctx.reply(`✅ Removed @${target.split("@")[0]}`);
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}. The bot may not be admin, or the member may not be removable.`);
    }
  }
};
