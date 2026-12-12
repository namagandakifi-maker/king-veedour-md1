module.exports = {
  name: "guess",
  aliases: ["numberguess"],
  category: "games",
  description: "Guess a number between 1-10 chosen by the bot",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const guess = parseInt(ctx.args[0], 10);
    if (!guess || guess < 1 || guess > 10) return ctx.reply("Usage: .guess <number 1-10>");
    const answer = Math.floor(Math.random() * 10) + 1;
    await ctx.reply(guess === answer ? `🎉 Correct! The number was ${answer}` : `❌ Wrong! The number was ${answer}`);
  }
};
