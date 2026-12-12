module.exports = {
  name: "choose",
  aliases: ["pick"],
  category: "fun",
  description: "Let the bot choose between options: .choose pizza, burger, sushi",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const options = ctx.args.join(" ").split(",").map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) return ctx.reply("Usage: .choose option1, option2, option3");
    await ctx.reply(`🎯 I choose: ${options[Math.floor(Math.random() * options.length)]}`);
  }
};
