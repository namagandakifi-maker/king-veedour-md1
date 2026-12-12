const ytdl = require("ytdl-core");
module.exports = {
  name: "ytmp3",
  aliases: ["song", "play"],
  category: "downloader",
  description: "Download audio from a YouTube link",
  permission: "all",
  cooldown: 15,
  handler: async (ctx) => {
    const url = ctx.args[0];
    if (!url || !ytdl.validateURL(url)) return ctx.reply("Usage: .ytmp3 <youtube link>");
    await ctx.reply("⏳ Downloading audio, please wait...");
    try {
      const info = await ytdl.getInfo(url);
      const stream = ytdl(url, { filter: "audioonly", quality: "highestaudio" });
      const chunks = [];
      for await (const chunk of stream) chunks.push(chunk);
      await ctx.sock.sendMessage(ctx.chatId, {
        audio: Buffer.concat(chunks),
        mimetype: "audio/mp4",
        fileName: `${info.videoDetails.title}.mp3`
      }, { quoted: ctx.msg });
    } catch (e) {
      await ctx.reply(`❌ Download failed: ${e.message}`);
    }
  }
};
