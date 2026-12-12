module.exports = {
  name: "coinflip",
  aliases: ["flip", "coin"],
  category: "fun",
  description: "Flip a coin",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    await ctx.reply(`🪙 ${Math.random() < 0.5 ? "Heads" : "Tails"}`);
  }
};
