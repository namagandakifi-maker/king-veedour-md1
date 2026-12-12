module.exports = {
  name: "urldecode",
  aliases: [],
  category: "utility",
  description: "URL-decode a string: .urldecode <text>",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .urldecode <text>");
    try {
      await ctx.reply(decodeURIComponent(text));
    } catch {
      await ctx.reply("Invalid URL-encoded string");
    }
  }
};
