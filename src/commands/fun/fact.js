const axios = require("axios");
module.exports = {
  name: "fact",
  aliases: [],
  category: "fun",
  description: "Get a random interesting fact",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    try {
      const res = await axios.get("https://uselessfacts.jsph.pl/api/v2/facts/random", { timeout: 8000 });
      await ctx.reply(`💡 ${res.data.text}`);
    } catch {
      await ctx.reply("💡 Honey never spoils — archaeologists have found 3,000-year-old honey that's still edible.");
    }
  }
};
