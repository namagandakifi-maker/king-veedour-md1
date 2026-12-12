module.exports = {
  name: "instagram",
  aliases: ["igdl", "ig"],
  category: "downloader",
  description: "Download media from an Instagram post link",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !url.includes("instagram.com")) return ctx.reply("Usage: .instagram <instagram post link>");
    await ctx.reply("⚠️ Instagram downloading requires a configured downloader API (Instagram blocks unauthenticated scraping). Add an Instagram-compatible API in API Manager → Downloader API to enable this.");
  }
};
