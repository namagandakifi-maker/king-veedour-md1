module.exports = {
  name: "imagine",
  aliases: ["aiimage"],
  category: "ai",
  description: "Generate an AI image from a text prompt (requires an image-generation API)",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const prompt = ctx.args.join(" ");
    if (!prompt) return ctx.reply("Usage: .imagine <description>");
    await ctx.reply("⚠️ Image generation requires an image API (DALL·E, Stability, etc.) configured in API Manager. Add one to enable this command.");
  }
};
