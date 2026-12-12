const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const sharp = require("sharp");
module.exports = {
  name: "grey",
  aliases: ["grayscale", "bw"],
  category: "media",
  description: "Convert a replied image to grayscale",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) return ctx.reply("Reply to an image with .grey");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    const out = await sharp(buffer).grayscale().toBuffer();
    await ctx.sock.sendMessage(ctx.chatId, { image: out }, { quoted: ctx.msg });
  }
};
