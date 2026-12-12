const compliments = ["You light up every room you walk into.", "Your smile is contagious.", "You have impeccable taste.", "You're more fun than a ball pit filled with candy.", "You're a gift to those around you."];
module.exports = {
  name: "compliment",
  aliases: [],
  category: "fun",
  description: "Send a compliment to someone — mention them: .compliment @user",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const text = compliments[Math.floor(Math.random() * compliments.length)];
    if (mentioned) {
      await ctx.sock.sendMessage(ctx.chatId, { text: `@${mentioned.split("@")[0]} ${text}`, mentions: [mentioned] });
    } else {
      await ctx.reply(text);
    }
  }
};
