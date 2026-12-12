const axios = require("axios");
module.exports = {
  name: "joke",
  aliases: [],
  category: "fun",
  description: "Get a random joke",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    try {
      const res = await axios.get("https://official-joke-api.appspot.com/random_joke", { timeout: 8000 });
      await ctx.reply(`😂 ${res.data.setup}\n\n${res.data.punchline}`);
    } catch {
      await ctx.reply("😂 Why don't scientists trust atoms? Because they make up everything!");
    }
  }
};
