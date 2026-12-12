module.exports = {
  name: "block",
  aliases: [],
  category: "owner",
  description: "Block a user from using the bot entirely (reply to their message or mention them)",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const quotedParticipant = ctx.msg.message?.extendedTextMessage?.contextInfo?.participant;
    const target = (mentioned || quotedParticipant || "").split("@")[0];
    if (!target) return ctx.reply("Mention or reply to the user you want to block");
    if (!ctx.db.data.banned.includes(target)) ctx.db.data.banned.push(target);
    await ctx.db.write();
    await ctx.reply(`🚫 Blocked ${target} from using the bot`);
  }
};
