module.exports = {
  name: "tiktok",
  aliases: ["tt"],
  category: "downloader",
  description: "Download a TikTok video without watermark",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !url.includes("tiktok.com")) return ctx.reply("Usage: .tiktok <tiktok link>");
    await ctx.reply("⚠️ TikTok downloading requires a configured downloader API. Add one in API Manager → Downloader API to enable this.");
  }
};
