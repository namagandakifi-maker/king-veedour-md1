module.exports = {
  name: "setpp",
  aliases: [],
  category: "owner",
  description: "Set the bot's WhatsApp profile picture by replying to an image",
  permission: "owner",
  cooldown: 10,
  handler: async (ctx) => {
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) return ctx.reply("Reply to an image with .setpp");
    const { downloadMediaMessage } = require("@whiskeysockets/baileys");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    await ctx.sock.updateProfilePicture(ctx.sock.user.id, buffer);
    await ctx.reply("✅ Bot profile picture updated");
  }
};
