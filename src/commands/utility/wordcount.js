module.exports = {
  name: "wordcount",
  aliases: ["charcount"],
  category: "utility",
  description: "Count words and characters in text",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .wordcount <text>");
    const words = text.trim().split(/\s+/).length;
    await ctx.reply(`📝 Words: ${words}\nCharacters: ${text.length}`);
  }
};
