module.exports = {
  name: "ship",
  aliases: [],
  category: "fun",
  description: "Ship two people together with a compatibility score: .ship @user1 @user2",
  permission: "all",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const mentions = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
    if (mentions.length < 2) return ctx.reply("Mention two people: .ship @user1 @user2");
    const score = Math.floor(Math.random() * 101);
    await ctx.sock.sendMessage(ctx.chatId, {
      text: `💘 @${mentions[0].split("@")[0]} + @${mentions[1].split("@")[0]} = ${score}% compatible!`,
      mentions
    });
  }
};
