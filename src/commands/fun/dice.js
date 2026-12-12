module.exports = {
  name: "dice",
  aliases: ["roll"],
  category: "fun",
  description: "Roll a six-sided dice",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    await ctx.reply(`🎲 You rolled a ${Math.floor(Math.random() * 6) + 1}`);
  }
};
