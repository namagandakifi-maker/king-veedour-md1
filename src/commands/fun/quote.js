const axios = require("axios");
module.exports = {
  name: "quote",
  aliases: [],
  category: "fun",
  description: "Get a random inspirational quote",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    try {
      const res = await axios.get("https://api.quotable.io/random", { timeout: 8000 });
      await ctx.reply(`💬 "${res.data.content}"\n— ${res.data.author}`);
    } catch {
      await ctx.reply('💬 "The only way to do great work is to love what you do." — Steve Jobs');
    }
  }
};
