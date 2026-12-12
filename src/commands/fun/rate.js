module.exports = {
  name: "rate",
  aliases: [],
  category: "fun",
  description: "Get a random rating out of 10 for anything: .rate pizza",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const thing = ctx.args.join(" ") || "that";
    await ctx.reply(`⭐ I rate ${thing}: ${Math.floor(Math.random() * 11)}/10`);
  }
};
