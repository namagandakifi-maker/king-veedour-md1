module.exports = {
  name: "base64",
  aliases: [],
  category: "utility",
  description: "Encode text to base64: .base64 encode <text> | .base64 decode <text>",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const [mode, ...rest] = ctx.args;
    const text = rest.join(" ");
    if (!["encode", "decode"].includes(mode) || !text) return ctx.reply("Usage: .base64 encode <text> | .base64 decode <text>");
    try {
      const result = mode === "encode" ? Buffer.from(text).toString("base64") : Buffer.from(text, "base64").toString("utf8");
      await ctx.reply(result);
    } catch {
      await ctx.reply("Invalid input for that operation");
    }
  }
};
