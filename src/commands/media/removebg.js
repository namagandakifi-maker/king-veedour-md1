const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const axios = require("axios");
const FormData = require("form-data");
module.exports = {
  name: "rmbg",
  aliases: ["removebg"],
  category: "media",
  description: "Remove the background from a replied image (requires Remove.bg API key configured in API Manager)",
  permission: "all",
  cooldown: 10,
  handler: async (ctx) => {
    const api = ctx.db.data.apis.removebg;
    if (!api.enabled || !api.apiKey) return ctx.reply("⚠️ This command needs a Remove.bg API key. Add one in the dashboard's API Manager.");
    const quoted = ctx.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!quoted?.imageMessage) return ctx.reply("Reply to an image with .rmbg");
    const buffer = await downloadMediaMessage({ message: quoted, key: ctx.msg.key }, "buffer", {});
    const form = new FormData();
    form.append("image_file", buffer, "image.png");
    form.append("size", "auto");
    const res = await axios.post(api.endpoint, form, {
      headers: { ...form.getHeaders(), "X-Api-Key": api.apiKey },
      responseType: "arraybuffer",
      timeout: api.timeout
    });
    await ctx.sock.sendMessage(ctx.chatId, { image: Buffer.from(res.data) }, { quoted: ctx.msg });
  }
};
