const axios = require("axios");
module.exports = {
  name: "meme",
  aliases: [],
  category: "fun",
  description: "Get a random meme image",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    try {
      const res = await axios.get("https://meme-api.com/gimme", { timeout: 10000 });
      await ctx.sock.sendMessage(ctx.chatId, { image: { url: res.data.url }, caption: res.data.title }, { quoted: ctx.msg });
    } catch {
      await ctx.reply("Couldn't fetch a meme right now, try again shortly.");
    }
  }
};
