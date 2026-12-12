const axios = require("axios");
module.exports = {
  name: "wikipedia",
  aliases: ["wiki"],
  category: "ai",
  description: "Get a short Wikipedia summary of a topic",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("Usage: .wikipedia <topic>");
    try {
      const res = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`, { timeout: 10000 });
      await ctx.reply(`📚 *${res.data.title}*\n\n${res.data.extract}`);
    } catch {
      await ctx.reply("No Wikipedia article found for that topic.");
    }
  }
};
