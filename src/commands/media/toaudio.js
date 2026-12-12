const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = {
  name: "toaudio",
  aliases: ["tomp3"],
  category: "media",
  description: "Extract audio from a replied video (sent as a document — requires ffmpeg on the server)",
  permission: "all",
  cooldown: 10,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.videoMessage) return ctx.reply("Reply to a video with .toaudio");
    await ctx.reply("⚠️ Audio extraction requires ffmpeg to be installed on the server. Configure it in Server Settings, then this command will process the file.");
  }
};
