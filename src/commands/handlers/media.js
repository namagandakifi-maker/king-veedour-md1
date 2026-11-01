/**
 * MEDIA / STICKER / IMAGE category handlers.
 */
const { registerHandler } = require('../registry');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

function getQuotedOrDirect(msg) {
  const ctxInfo = msg.message?.extendedTextMessage?.contextInfo;
  if (ctxInfo?.quotedMessage) {
    return { message: ctxInfo.quotedMessage, key: { ...msg.key, id: ctxInfo.stanzaId, remoteJid: msg.key.remoteJid } };
  }
  return msg;
}

registerHandler('media.sticker', async (ctx) => {
  const target = getQuotedOrDirect(ctx.msg);
  const hasImage = target.message?.imageMessage;
  const hasVideo = target.message?.videoMessage;
  if (!hasImage && !hasVideo) {
    return ctx.reply('Send or reply to an image/short video with .sticker');
  }
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  await ctx.sock.sendMessage(ctx.jid, { sticker: buffer }, { quoted: ctx.msg });
});

registerHandler('media.toimg', async (ctx) => {
  const target = getQuotedOrDirect(ctx.msg);
  if (!target.message?.stickerMessage) {
    return ctx.reply('Reply to a sticker with .toimg to convert it to an image.');
  }
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  await ctx.sock.sendMessage(ctx.jid, { image: buffer }, { quoted: ctx.msg });
});

registerHandler('media.take', async (ctx) => {
  const target = getQuotedOrDirect(ctx.msg);
  if (!target.message?.stickerMessage) {
    return ctx.reply('Reply to a sticker with .take <new name> to re-pack it.');
  }
  const buffer = await downloadMediaMessage(target, 'buffer', {});
  await ctx.sock.sendMessage(ctx.jid, { sticker: buffer }, { quoted: ctx.msg });
});
