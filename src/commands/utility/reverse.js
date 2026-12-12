module.exports = {
  name: "reverse",
  aliases: [],
  category: "utility",
  description: "Reverse a string of text",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .reverse <text>");
    await ctx.reply(text.split("").reverse().join(""));
  }
};
