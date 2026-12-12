module.exports = {
  name: "urlencode",
  aliases: [],
  category: "utility",
  description: "URL-encode a string: .urlencode <text>",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .urlencode <text>");
    await ctx.reply(encodeURIComponent(text));
  }
};
