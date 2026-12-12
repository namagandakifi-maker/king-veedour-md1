const axios = require("axios");
module.exports = {
  name: "currency",
  aliases: ["convert"],
  category: "utility",
  description: "Convert currency: .currency 100 USD NGN",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const [amount, from, to] = ctx.args;
    if (!amount || !from || !to) return ctx.reply("Usage: .currency <amount> <from> <to>  e.g. .currency 100 USD NGN");
    try {
      const res = await axios.get(`https://open.er-api.com/v6/latest/${from.toUpperCase()}`, { timeout: 10000 });
      const rate = res.data.rates[to.toUpperCase()];
      if (!rate) return ctx.reply("Unknown currency code");
      await ctx.reply(`💱 ${amount} ${from.toUpperCase()} = ${(amount * rate).toFixed(2)} ${to.toUpperCase()}`);
    } catch {
      await ctx.reply("Currency conversion failed, try again shortly.");
    }
  }
};
