const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = {
  name: "toimg",
  aliases: ["simage"],
  category: "media",
  description: "Convert a replied sticker back into an image",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.stickerMessage) return ctx.reply("Reply to a sticker with .toimg");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    await ctx.sock.sendMessage(ctx.chatId, { image: buffer }, { quoted: ctx.msg });
  }
};
