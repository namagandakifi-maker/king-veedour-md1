const axios = require("axios");
module.exports = {
  name: "shorturl",
  aliases: ["short"],
  category: "utility",
  description: "Shorten a long URL",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url) return ctx.reply("Usage: .shorturl <link>");
    try {
      const res = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, { timeout: 10000 });
      await ctx.reply(`🔗 ${res.data}`);
    } catch {
      await ctx.reply("Couldn't shorten that URL right now.");
    }
  }
};
