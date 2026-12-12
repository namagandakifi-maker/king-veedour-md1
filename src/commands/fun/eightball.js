const answers = ["Yes, definitely.", "It is certain.", "Without a doubt.", "Ask again later.", "Cannot predict now.", "Don't count on it.", "My reply is no.", "Very doubtful.", "Most likely.", "Outlook good."];
module.exports = {
  name: "8ball",
  aliases: ["eightball"],
  category: "fun",
  description: "Ask the magic 8-ball a question",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    if (!ctx.args.length) return ctx.reply("Usage: .8ball <your question>");
    await ctx.reply(`🎱 ${answers[Math.floor(Math.random() * answers.length)]}`);
  }
};
