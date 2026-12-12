module.exports = {
  name: "apk",
  aliases: [],
  category: "downloader",
  description: "Fetch an Android app's APK download link from the Play Store",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("Usage: .apk <app name>");
    await ctx.reply("⚠️ APK lookup requires a configured search/downloader API. Add one in API Manager to enable this.");
  }
};
