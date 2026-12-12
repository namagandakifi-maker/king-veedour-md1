module.exports = {
  name: "facebook",
  aliases: ["fb"],
  category: "downloader",
  description: "Download a video from a Facebook post link",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !url.includes("facebook.com")) return ctx.reply("Usage: .facebook <facebook video link>");
    await ctx.reply("⚠️ Facebook downloading requires a configured downloader API. Add one in API Manager → Downloader API to enable this.");
  }
};
