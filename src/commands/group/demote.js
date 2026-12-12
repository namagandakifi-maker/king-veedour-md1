module.exports = {
  name: "demote",
  aliases: [],
  category: "group",
  description: "Remove admin rights from a member (reply to or mention them)",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedParticipant = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
    const target = mentioned || quotedParticipant;
    if (!target) return ctx.reply("Mention or reply to the member you want to demote");
    try {
      await ctx.sock.groupParticipantsUpdate(ctx.chatId, [target], "demote");
      await ctx.reply(`✅ Demoted @${target.split("@")[0]}`);
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
