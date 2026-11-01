/**
 * DOWNLOADER / SEARCH category handlers. Same honesty rule as ai.js: these
 * call whatever downloader/search API the owner configures in API Manager.
 * With nothing configured, they say so rather than returning fake links.
 */
const { registerHandler } = require('../registry');
const { getApiConfig } = require('../../api/apiManager');

registerHandler('downloader.ytdl', async (ctx) => {
  const url = ctx.args[0];
  if (!url) return ctx.reply('Usage: .ytdl <youtube url>');
  const config = getApiConfig('downloader');
  if (!config || !config.enabled) {
    return ctx.reply('⚠️ Downloader API is not configured. Owner: set one up in Dashboard → API Manager → Downloader.');
  }
  try {
    const apiKey = config.api_key_encrypted ? Buffer.from(config.api_key_encrypted, 'base64').toString('utf8') : '';
    const res = await fetch(`${config.endpoint}?url=${encodeURIComponent(url)}`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    });
    if (!res.ok) throw new Error(`Downloader API returned ${res.status}`);
    const data = await res.json();
    const link = data.url || data.download_url || data.result?.url;
    if (!link) throw new Error('Downloader API returned no download link.');
    await ctx.reply(`✅ Download ready:\n${link}`);
  } catch (e) {
    await ctx.reply(`⚠️ Download failed: ${e.message}`);
  }
});

registerHandler('search.search', async (ctx) => {
  const query = ctx.args.join(' ');
  if (!query) return ctx.reply('Usage: .search <query>');
  const config = getApiConfig('search');
  if (!config || !config.enabled) {
    return ctx.reply('⚠️ Search API is not configured. Owner: set one up in Dashboard → API Manager → Search.');
  }
  try {
    const apiKey = config.api_key_encrypted ? Buffer.from(config.api_key_encrypted, 'base64').toString('utf8') : '';
    const res = await fetch(`${config.endpoint}?q=${encodeURIComponent(query)}`, {
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    });
    if (!res.ok) throw new Error(`Search API returned ${res.status}`);
    const data = await res.json();
    const results = (data.results || data.items || []).slice(0, 5);
    if (!results.length) return ctx.reply('No results found.');
    const text = results.map((r, i) => `${i + 1}. ${r.title || r.name}\n${r.url || r.link || ''}`).join('\n\n');
    await ctx.reply(text);
  } catch (e) {
    await ctx.reply(`⚠️ Search failed: ${e.message}`);
  }
});
