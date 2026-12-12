const axios = require("axios");
module.exports = {
  name: "weather",
  aliases: [],
  category: "utility",
  description: "Get current weather for a city (requires Weather API key in API Manager)",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const api = ctx.db.data.apis.weather;
    const city = ctx.args.join(" ");
    if (!city) return ctx.reply("Usage: .weather <city>");
    if (!api.enabled || !api.apiKey) return ctx.reply("⚠️ Weather lookup needs an OpenWeatherMap API key. Add one in the dashboard's API Manager.");
    try {
      const res = await axios.get(api.endpoint, { params: { q: city, appid: api.apiKey, units: "metric" }, timeout: api.timeout });
      const d = res.data;
      await ctx.reply(`🌤️ ${d.name}: ${d.weather[0].description}\n🌡️ ${d.main.temp}°C (feels like ${d.main.feels_like}°C)\n💧 Humidity: ${d.main.humidity}%`);
    } catch (e) {
      await ctx.reply(`❌ Couldn't fetch weather: ${e.response?.data?.message || e.message}`);
    }
  }
};
