const axios = require("axios");
module.exports = {
  name: "ai",
  aliases: ["gpt", "ask"],
  category: "ai",
  description: "Chat with the configured AI provider",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const api = ctx.db.data.apis.ai;
    const prompt = ctx.args.join(" ");
    if (!prompt) return ctx.reply("Usage: .ai <your question>");
    if (!api.enabled || !api.apiKey) return ctx.reply("⚠️ AI is not configured yet. Add an API key in the dashboard's AI Settings.");
    try {
      const res = await axios.post(
        api.endpoint,
        {
          model: api.model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 500
        },
        { headers: { Authorization: `Bearer ${api.apiKey}` }, timeout: api.timeout }
      );
      const reply = res.data.choices?.[0]?.message?.content || "No response from AI provider.";
      await ctx.reply(reply);
    } catch (e) {
      await ctx.reply(`❌ AI request failed: ${e.response?.data?.error?.message || e.message}`);
    }
  }
};
