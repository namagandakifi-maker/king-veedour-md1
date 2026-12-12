const axios = require("axios");
module.exports = {
  name: "define",
  aliases: ["dictionary"],
  category: "ai",
  description: "Look up a word's definition",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const word = ctx.args[0];
    if (!word) return ctx.reply("Usage: .define <word>");
    try {
      const res = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 10000 });
      const entry = res.data[0];
      const meaning = entry.meanings[0];
      await ctx.reply(`📖 *${entry.word}*\n${meaning.partOfSpeech}: ${meaning.definitions[0].definition}`);
    } catch {
      await ctx.reply("No definition found for that word.");
    }
  }
};
