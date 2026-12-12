const truths = ["What's your biggest fear?", "What's the most embarrassing thing you've done?", "Who's your secret crush?", "What's a secret you've never told anyone?", "What's the worst lie you've ever told?"];
module.exports = {
  name: "truth",
  aliases: [],
  category: "fun",
  description: "Get a random truth question",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    await ctx.reply(`🤔 Truth: ${truths[Math.floor(Math.random() * truths.length)]}`);
  }
};
