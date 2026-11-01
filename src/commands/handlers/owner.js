/**
 * OWNER category handlers - require permission: 'owner' in the commands table.
 */
const { registerHandler } = require('../registry');
const { setSetting, getAllSettings } = require('../../db/database');

registerHandler('owner.setprefix', async (ctx) => {
  const newPrefix = ctx.args[0];
  if (!newPrefix || newPrefix.length > 3) return ctx.reply('Usage: .setprefix <1-3 chars>');
  setSetting('prefix', newPrefix);
  await ctx.reply(`✅ Prefix changed to: ${newPrefix}`);
});

registerHandler('owner.setbotname', async (ctx) => {
  const name = ctx.args.join(' ');
  if (!name) return ctx.reply('Usage: .setbotname <name>');
  setSetting('bot_name', name);
  await ctx.reply(`✅ Bot name changed to: ${name}`);
});

registerHandler('owner.broadcast', async (ctx) => {
  // Broadcasts to groups the bot is currently a participant in only - never
  // to arbitrary numbers scraped from elsewhere.
  const text = ctx.args.join(' ');
  if (!text) return ctx.reply('Usage: .broadcast <message>');
  const groups = await ctx.sock.groupFetchAllParticipating();
  const jids = Object.keys(groups);
  let sent = 0;
  for (const jid of jids) {
    try {
      await ctx.sock.sendMessage(jid, { text: `📢 *Broadcast*\n\n${text}` });
      sent += 1;
    } catch (_) {}
  }
  await ctx.reply(`✅ Broadcast sent to ${sent}/${jids.length} groups.`);
});

registerHandler('owner.block', async (ctx) => {
  const targets = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  const target = targets[0] || (ctx.args[0] ? `${ctx.args[0].replace(/[^0-9]/g, '')}@s.whatsapp.net` : null);
  if (!target) return ctx.reply('Mention or provide a number to block.');
  await ctx.sock.updateBlockStatus(target, 'block');
  await ctx.reply('✅ Number blocked.');
});

registerHandler('owner.unblock', async (ctx) => {
  const target = ctx.args[0] ? `${ctx.args[0].replace(/[^0-9]/g, '')}@s.whatsapp.net` : null;
  if (!target) return ctx.reply('Provide a number to unblock.');
  await ctx.sock.updateBlockStatus(target, 'unblock');
  await ctx.reply('✅ Number unblocked.');
});
