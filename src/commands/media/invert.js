const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const sharp = require("sharp");
module.exports = {
  name: "invert",
  aliases: ["negate"],
  category: "media",
  description: "Invert the colors of a replied image",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) return ctx.reply("Reply to an image with .invert");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    const out = await sharp(buffer).negate().toBuffer();
    await ctx.sock.sendMessage(ctx.chatId, { image: out }, { quoted: ctx.msg });
  }
};
