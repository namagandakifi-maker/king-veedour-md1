const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = {
  name: "sticker",
  aliases: ["s"],
  category: "media",
  description: "Convert a replied image/video into a sticker",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || ctx.msg.message;
    const media = quoted?.imageMessage || quoted?.videoMessage;
    if (!media) return ctx.reply("Reply to an image or short video with .sticker");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    await ctx.sock.sendMessage(ctx.chatId, { sticker: buffer }, { quoted: ctx.msg });
  }
};
