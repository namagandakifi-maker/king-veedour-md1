module.exports = {
  name: "unblock",
  aliases: [],
  category: "owner",
  description: "Unblock a previously blocked user",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedParticipant = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
    const target = (mentioned || quotedParticipant || ctx.args[0] || "").replace(/[^0-9]/g, "");
    if (!target) return ctx.reply("Mention, reply, or provide a number to unblock");
    ctx.db.data.banned = ctx.db.data.banned.filter((n) => n !== target);
    await ctx.db.write();
    await ctx.reply(`✅ Unblocked ${target}`);
  }
};
