const axios = require("axios");
module.exports = {
  name: "translate",
  aliases: ["tr"],
  category: "ai",
  description: "Translate text: .translate <lang-code> <text>",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const [lang, ...rest] = ctx.args;
    const text = rest.join(" ");
    if (!lang || !text) return ctx.reply("Usage: .translate <lang-code> <text>  e.g. .translate ha Hello there");
    try {
      const res = await axios.get("https://api.mymemory.translated.net/get", {
        params: { q: text, langpair: `en|${lang}` },
        timeout: 10000
      });
      await ctx.reply(res.data.responseData.translatedText);
    } catch (e) {
      await ctx.reply(`❌ Translation failed: ${e.message}`);
    }
  }
};
