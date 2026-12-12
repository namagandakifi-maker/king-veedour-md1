const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const sharp = require("sharp");
module.exports = {
  name: "blur",
  aliases: [],
  category: "media",
  description: "Blur a replied image",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) return ctx.reply("Reply to an image with .blur");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    const out = await sharp(buffer).blur(12).toBuffer();
    await ctx.sock.sendMessage(ctx.chatId, { image: out }, { quoted: ctx.msg });
  }
};
