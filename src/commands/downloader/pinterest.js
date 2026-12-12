module.exports = {
  name: "pinterest",
  aliases: ["pin"],
  category: "downloader",
  description: "Download an image from a Pinterest link",
  permission: "all",
  cooldown: 10,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !url.includes("pinterest")) return ctx.reply("Usage: .pinterest <pinterest link>");
    await ctx.reply("⚠️ Pinterest downloading requires a configured downloader API. Add one in API Manager → Downloader API to enable this.");
  }
};
