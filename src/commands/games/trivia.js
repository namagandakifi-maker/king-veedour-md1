const axios = require("axios");
module.exports = {
  name: "trivia",
  aliases: ["quiz"],
  category: "games",
  description: "Get a random trivia question",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    try {
      const res = await axios.get("https://opentdb.com/api.php?amount=1&type=multiple", { timeout: 10000 });
      const q = res.data.results[0];
      const options = [...q.incorrect_answers, q.correct_answer].sort(() => Math.random() - 0.5);
      await ctx.reply(
        `🧠 ${decodeURIComponent(q.question).replace(/&#039;/g, "'").replace(/&quot;/g, '"')}\n\n` +
        options.map((o, i) => `${i + 1}. ${o}`).join("\n") +
        `\n\nAnswer: ${q.correct_answer}`
      );
    } catch {
      await ctx.reply("Couldn't fetch trivia right now, try again shortly.");
    }
  }
};
