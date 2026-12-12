const axios = require("axios");
module.exports = {
  name: "summarize",
  aliases: [],
  category: "ai",
  description: "Summarize a block of text using the AI provider",
  permission: "all",
  cooldown: 8,
  handler: async (ctx) => {
    const api = ctx.db.data.apis.ai;
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .summarize <text to summarize>");
    if (!api.enabled || !api.apiKey) return ctx.reply("⚠️ AI is not configured yet. Add an API key in the dashboard's AI Settings.");
    try {
      const res = await axios.post(
        api.endpoint,
        { model: api.model, messages: [{ role: "user", content: `Summarize this concisely:\n\n${text}` }], max_tokens: 300 },
        { headers: { Authorization: `Bearer ${api.apiKey}` }, timeout: api.timeout }
      );
      await ctx.reply(res.data.choices?.[0]?.message?.content || "No response.");
    } catch (e) {
      await ctx.reply(`❌ Request failed: ${e.response?.data?.error?.message || e.message}`);
    }
  }
};
