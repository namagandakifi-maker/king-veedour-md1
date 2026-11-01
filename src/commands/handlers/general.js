/**
 * GENERAL category handlers - real, working logic, no placeholders.
 */
const os = require('os');
const { registerHandler } = require('../registry');
const { getAllSettings, db } = require('../../db/database');
const pkg = require('../../../package.json');

const START_TIME = Date.now();

function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (hours) parts.push(`${hours}h`);
  if (mins) parts.push(`${mins}m`);
  parts.push(`${secs}s`);
  return parts.join(' ');
}

registerHandler('general.ping', async (ctx) => {
  const start = Date.now();
  await ctx.reply('🏓 Pinging...');
  const latency = Date.now() - start;
  await ctx.reply(`🏓 Pong! ${latency}ms`);
});

registerHandler('general.alive', async (ctx) => {
  const settings = getAllSettings();
  await ctx.reply(
    `👑 *${settings.bot_name}* is alive!\n\n` +
    `⏱️ Uptime: ${formatUptime(Date.now() - START_TIME)}\n` +
    `📟 Prefix: ${settings.prefix}`
  );
});

registerHandler('general.runtime', async (ctx) => {
  await ctx.reply(`⏱️ Runtime: ${formatUptime(Date.now() - START_TIME)}\n🖥️ Server uptime: ${formatUptime(os.uptime() * 1000)}`);
});

registerHandler('general.owner', async (ctx) => {
  const settings = getAllSettings();
  const vcard =
    'BEGIN:VCARD\n' +
    'VERSION:3.0\n' +
    `FN:${settings.owner_name}\n` +
    `TEL;type=CELL;type=VOICE;waid=${settings.owner_number.replace(/[^0-9]/g, '')}:${settings.owner_number}\n` +
    'END:VCARD';
  await ctx.sock.sendMessage(ctx.jid, {
    contacts: { displayName: settings.owner_name, contacts: [{ vcard }] },
  }, { quoted: ctx.msg });
});

registerHandler('general.prefix', async (ctx) => {
  const settings = getAllSettings();
  await ctx.reply(`📟 Current prefix: ${settings.prefix}`);
});

registerHandler('general.menu', async (ctx) => {
  const settings = getAllSettings();
  const commands = db.prepare('SELECT name, category FROM commands WHERE enabled = 1 ORDER BY category, name').all();
  const byCategory = {};
  for (const c of commands) {
    byCategory[c.category] = byCategory[c.category] || [];
    byCategory[c.category].push(c.name);
  }
  let menu = `👑 *${settings.bot_name}* 👑\n\n`;
  menu += `Owner: ${settings.owner_name}\n`;
  menu += `Prefix: ${settings.prefix}\n`;
  menu += `Runtime: ${formatUptime(Date.now() - START_TIME)}\n`;
  menu += `Version: ${pkg.version}\n`;
  menu += `Commands: ${commands.length}\n\n`;
  for (const [cat, names] of Object.entries(byCategory)) {
    menu += `*${cat}*\n`;
    menu += names.map((n) => `  ${settings.prefix}${n}`).join('\n');
    menu += '\n\n';
  }
  await ctx.reply(menu.trim());
});

registerHandler('general.help', async (ctx) => {
  if (ctx.args[0]) {
    const cmd = db.prepare('SELECT * FROM commands WHERE name = ?').get(ctx.args[0].toLowerCase());
    if (!cmd) return ctx.reply(`❌ Unknown command: ${ctx.args[0]}`);
    await ctx.reply(
      `*${ctx.prefix}${cmd.name}*\n${cmd.description || 'No description.'}\n` +
      `Category: ${cmd.category}\nPermission: ${cmd.permission}\nScope: ${cmd.scope}`
    );
  } else {
    await ctx.reply(`Use ${ctx.prefix}menu to see all commands, or ${ctx.prefix}help <command> for details on one.`);
  }
});
