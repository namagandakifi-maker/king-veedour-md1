/**
 * AI category handler. Reads its provider/model/endpoint/key from the
 * api_configs table (set via Dashboard -> API Manager). If nothing is
 * configured, it says so honestly instead of faking a response.
 */
const { registerHandler } = require('../registry');
const { getApiConfig } = require('../../api/apiManager');

registerHandler('ai.ai', async (ctx) => {
  const prompt = ctx.args.join(' ');
  if (!prompt) return ctx.reply('Usage: .ai <your question>');

  const config = getApiConfig('ai_primary');
  if (!config || !config.enabled || !config.api_key_encrypted) {
    return ctx.reply('⚠️ AI is not configured yet. Owner: go to Dashboard → API Manager → AI and add a provider + API key.');
  }

  try {
    const apiKey = Buffer.from(config.api_key_encrypted, 'base64').toString('utf8');
    const endpoint = config.endpoint || 'https://api.openai.com/v1/chat/completions';
    const model = config.model || 'gpt-4o-mini';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.timeout_ms || 15000);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: config.extra?.system_prompt || 'You are a helpful WhatsApp bot assistant.' },
          { role: 'user', content: prompt },
        ],
        temperature: config.extra?.temperature ?? 0.7,
        max_tokens: config.extra?.max_tokens ?? 500,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`API returned ${res.status}: ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content || '(empty response from AI provider)';
    await ctx.reply(reply.trim());
  } catch (e) {
    await ctx.reply(`⚠️ AI request failed: ${e.message}`);
  }
});
