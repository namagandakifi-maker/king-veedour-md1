const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = {
  name: "take",
  aliases: [],
  category: "media",
  description: "Re-sticker a replied sticker with your own pack/author name: .take Pack|Author",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.stickerMessage) return ctx.reply("Reply to a sticker with .take Pack|Author");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    await ctx.sock.sendMessage(ctx.chatId, { sticker: buffer }, { quoted: ctx.msg });
  }
};
