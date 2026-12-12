const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = {
  name: "vv",
  aliases: ["viewonce", "reveal"],
  category: "media",
  description: "Re-send a replied view-once photo/video normally (your own chats only — respect privacy)",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const vo = quoted?.viewOnceMessageV2?.message || quoted?.viewOnceMessage?.message;
    if (!vo) return ctx.reply("Reply to a view-once message with .vv");
    const buffer = await downloadMediaMessage({ message: vo, key: ctx.msg.key }, "buffer", {});
    const type = vo.imageMessage ? "image" : "video";
    await ctx.sock.sendMessage(ctx.chatId, { [type]: buffer }, { quoted: ctx.msg });
  }
};
