const QRCode = require("qrcode");
module.exports = {
  name: "qrcode",
  aliases: ["qr"],
  category: "utility",
  description: "Generate a QR code from text: .qrcode <text>",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .qrcode <text>");
    const buffer = await QRCode.toBuffer(text, { width: 400 });
    await ctx.sock.sendMessage(ctx.chatId, { image: buffer, caption: "📱 QR Code" }, { quoted: ctx.msg });
  }
};
