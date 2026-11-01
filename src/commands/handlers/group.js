/**
 * GROUP / MODERATION / ADMIN category handlers.
 *
 * Intentionally NOT included, and will never be added: anything to seize
 * admin rights without being granted them, or to disrupt/"crash" a group.
 * Every action here uses only the legitimate Baileys group API and reports
 * failure honestly when WhatsApp rejects an operation.
 */
const { registerHandler } = require('../registry');
const { db } = require('../../db/database');

function ensureGroup(ctx) {
  if (!ctx.isGroup) throw new Error('This command only works in groups.');
}

registerHandler('group.groupinfo', async (ctx) => {
  ensureGroup(ctx);
  const meta = await ctx.sock.groupMetadata(ctx.jid);
  await ctx.reply(
    `*${meta.subject}*\n\n` +
    `${meta.desc || 'No description.'}\n\n` +
    `👥 Members: ${meta.participants.length}\n` +
    `🆔 ID: ${meta.id}\n` +
    `📅 Created: ${new Date(meta.creation * 1000).toLocaleDateString()}`
  );
});

registerHandler('group.admins', async (ctx) => {
  ensureGroup(ctx);
  const meta = await ctx.sock.groupMetadata(ctx.jid);
  const admins = meta.participants.filter((p) => p.admin);
  if (!admins.length) return ctx.reply('No admins found in this group.');
  const list = admins.map((a) => `@${a.id.split('@')[0]}`).join('\n');
  await ctx.sock.sendMessage(ctx.jid, { text: `👮 *Group Admins:*\n${list}`, mentions: admins.map((a) => a.id) }, { quoted: ctx.msg });
});

registerHandler('group.tagall', async (ctx) => {
  ensureGroup(ctx);
  const meta = await ctx.sock.groupMetadata(ctx.jid);
  const mentions = meta.participants.map((p) => p.id);
  const text = ctx.args.join(' ') || 'Attention everyone!';
  const list = meta.participants.map((p) => `@${p.id.split('@')[0]}`).join(' ');
  await ctx.sock.sendMessage(ctx.jid, { text: `${text}\n\n${list}`, mentions }, { quoted: ctx.msg });
});

registerHandler('group.promote', async (ctx) => {
  ensureGroup(ctx);
  const targets = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  if (!targets.length) return ctx.reply('Mention the member(s) to promote.');
  const result = await ctx.sock.groupParticipantsUpdate(ctx.jid, targets, 'promote');
  const failed = result.filter((r) => r.status !== '200');
  if (failed.length) {
    return ctx.reply(`⚠️ WhatsApp rejected promoting ${failed.length} member(s). The bot must be a group admin to promote others.`);
  }
  await ctx.reply(`✅ Promoted ${targets.length} member(s) to admin.`);
});

registerHandler('group.demote', async (ctx) => {
  ensureGroup(ctx);
  const targets = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  if (!targets.length) return ctx.reply('Mention the member(s) to demote.');
  const result = await ctx.sock.groupParticipantsUpdate(ctx.jid, targets, 'demote');
  const failed = result.filter((r) => r.status !== '200');
  if (failed.length) {
    return ctx.reply(`⚠️ WhatsApp rejected demoting ${failed.length} member(s). The bot must be a group admin.`);
  }
  await ctx.reply(`✅ Demoted ${targets.length} member(s).`);
});

registerHandler('group.add', async (ctx) => {
  ensureGroup(ctx);
  const numbers = ctx.args.map((a) => a.replace(/[^0-9]/g, '')).filter(Boolean);
  if (!numbers.length) return ctx.reply('Provide the phone number(s) to add, e.g. .add 234801234567');
  const jids = numbers.map((n) => `${n}@s.whatsapp.net`);
  const result = await ctx.sock.groupParticipantsUpdate(ctx.jid, jids, 'add');
  const failed = result.filter((r) => r.status !== '200');
  if (failed.length === jids.length) {
    return ctx.reply('⚠️ WhatsApp rejected adding all provided numbers (they may have privacy settings preventing direct add, or invalid numbers).');
  }
  await ctx.reply(`✅ Added ${jids.length - failed.length}/${jids.length} member(s). ${failed.length ? `${failed.length} rejected by WhatsApp.` : ''}`);
});

registerHandler('group.remove', async (ctx) => {
  ensureGroup(ctx);
  const targets = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [];
  if (!targets.length) return ctx.reply('Mention the member(s) to remove.');
  const result = await ctx.sock.groupParticipantsUpdate(ctx.jid, targets, 'remove');
  const failed = result.filter((r) => r.status !== '200');
  if (failed.length) {
    return ctx.reply(`⚠️ WhatsApp rejected removing ${failed.length} member(s). The bot must be a group admin.`);
  }
  await ctx.reply(`✅ Removed ${targets.length} member(s).`);
});

registerHandler('group.setname', async (ctx) => {
  ensureGroup(ctx);
  const name = ctx.args.join(' ');
  if (!name) return ctx.reply('Provide a new group name.');
  await ctx.sock.groupUpdateSubject(ctx.jid, name);
  await ctx.reply(`✅ Group name updated to: ${name}`);
});

registerHandler('group.setdesc', async (ctx) => {
  ensureGroup(ctx);
  const desc = ctx.args.join(' ');
  if (!desc) return ctx.reply('Provide a new group description.');
  await ctx.sock.groupUpdateDescription(ctx.jid, desc);
  await ctx.reply('✅ Group description updated.');
});

registerHandler('group.lock', async (ctx) => {
  ensureGroup(ctx);
  await ctx.sock.groupSettingUpdate(ctx.jid, 'announcement');
  await ctx.reply('🔒 Group locked. Only admins can send messages.');
});

registerHandler('group.unlock', async (ctx) => {
  ensureGroup(ctx);
  await ctx.sock.groupSettingUpdate(ctx.jid, 'not_announcement');
  await ctx.reply('🔓 Group unlocked. All members can send messages.');
});

registerHandler('group.invitelink', async (ctx) => {
  ensureGroup(ctx);
  try {
    const code = await ctx.sock.groupInviteCode(ctx.jid);
    await ctx.reply(`🔗 https://chat.whatsapp.com/${code}`);
  } catch (e) {
    await ctx.reply('⚠️ Could not fetch invite link. The bot must be a group admin.');
  }
});

registerHandler('group.antilink', async (ctx) => {
  ensureGroup(ctx);
  const mode = (ctx.args[0] || '').toLowerCase();
  if (!['on', 'off'].includes(mode)) return ctx.reply(`Usage: ${ctx.prefix}antilink on|off`);
  db.prepare(`
    INSERT INTO groups_config (jid, antilink_enabled) VALUES (?, ?)
    ON CONFLICT(jid) DO UPDATE SET antilink_enabled = excluded.antilink_enabled, updated_at = datetime('now')
  `).run(ctx.jid, mode === 'on' ? 1 : 0);
  await ctx.reply(`✅ Anti-link ${mode === 'on' ? 'enabled' : 'disabled'} for this group.`);
});
