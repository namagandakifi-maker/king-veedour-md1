module.exports = {
  name: "promote",
  aliases: [],
  category: "group",
  description: "Promote a member to admin (reply to or mention them)",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedParticipant = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
    const target = mentioned || quotedParticipant;
    if (!target) return ctx.reply("Mention or reply to the member you want to promote");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], "promote");
      await ctx.reply(`✅ Promoted @${target.split("@")[0]} to admin`);
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
