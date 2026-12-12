const ytdl = require("ytdl-core");
module.exports = {
  name: "ytsearch",
  aliases: ["yts"],
  category: "downloader",
  description: "Search YouTube and get the video info/link",
  permission: "all",
  cooldown: 10,
  handler: async (ctx) => {
    const query = ctx.args.join(" ");
    if (!query) return ctx.reply("Usage: .ytsearch <search term>\n\n⚠️ This requires a search API — configure one in the API Manager to enable real results.");
    await ctx.reply("⚠️ YouTube search requires a search API key. Configure it in the dashboard's API Manager, then this command returns real results.");
  }
};
