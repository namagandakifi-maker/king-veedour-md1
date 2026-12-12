const ytdl = require("ytdl-core");
module.exports = {
  name: "ytmp4",
  aliases: ["video", "yt"],
  category: "downloader",
  description: "Download video from a YouTube link",
  permission: "all",
  cooldown: 20,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !ytdl.validateURL(url)) return ctx.reply("Usage: .ytmp4 <youtube link>");
    await ctx.reply("⏳ Downloading video, please wait...");
    try {
      const info = await ytdl.getInfo(url);
      const stream = ytdl(url, { filter: "audioandvideo", quality: "lowest" }); // lowest to stay within WhatsApp size limits
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      await ctx.sock.sendMessage(ctx.chatId, {
        video: Buffer.concat(chunks),
        caption: info.videoDetails.title
      }, { quoted: ctx.msg });
    } catch (e) {
      await ctx.reply(`❌ Download failed: ${e.message}`);
    }
  }
};
