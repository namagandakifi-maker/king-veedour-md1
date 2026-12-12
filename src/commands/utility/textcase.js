module.exports = {
  name: "textcase",
  aliases: ["uppercase", "lowercase"],
  category: "utility",
  description: "Change text case: .textcase upper <text> | .textcase lower <text>",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const [mode, ...rest] = ctx.args;
    const text = rest.join(" ");
    if (!["upper", "lower"].includes(mode) || !text) return ctx.reply("Usage: .textcase upper <text> | .textcase lower <text>");
    await ctx.reply(mode === "upper" ? text.toUpperCase() : text.toLowerCase());
  }
};
