/**
 * UTILITY category handlers.
 */
const { registerHandler } = require('../registry');

registerHandler('utility.calc', async (ctx) => {
  const expr = ctx.args.join(' ');
  if (!expr) return ctx.reply('Usage: .calc 2+2*3');
  if (!/^[0-9+\-*/().\s]+$/.test(expr)) return ctx.reply('Only numbers and + - * / ( ) are allowed.');
  try {
    // Safe-ish: input is restricted to digits and arithmetic operators above.
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${expr})`)();
    await ctx.reply(`🧮 ${expr} = ${result}`);
  } catch (e) {
    await ctx.reply('⚠️ Invalid expression.');
  }
});

registerHandler('utility.time', async (ctx) => {
  const { getSetting } = require('../../db/database');
  const tz = getSetting('timezone', 'Africa/Lagos');
  const now = new Date().toLocaleString('en-US', { timeZone: tz });
  await ctx.reply(`🕐 Current time (${tz}): ${now}`);
});

registerHandler('utility.jid', async (ctx) => {
  await ctx.reply(`Your JID: ${ctx.senderJid}\nChat JID: ${ctx.jid}`);
});

registerHandler('utility.translate', async (ctx) => {
  await ctx.reply('⚠️ Translation requires a configured Search/AI API in the dashboard → API Manager. None is configured yet.');
});
