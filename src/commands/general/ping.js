module.exports = {
  name: "ping",
  aliases: ["p"],
  category: "general",
  description: "Check the bot's response latency",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const start = Date.now();
    const sent = await ctx.reply("🏓 Pinging...");
    const latency = Date.now() - start;
    await ctx.sock.sendMessage(ctx.chatId, {
      text: `╭─❮ ⚡ ${ctx.db.data.settings.botName} PING ❯\n│ 🏓 Pong: ${latency}ms\n│ 📶 Speed: ${latency < 400 ? "🟢 Fast" : latency < 900 ? "🟡 Fair" : "🔴 Slow"}\n│ 🟢 Status: Online\n╰────────────`,
      edit: sent.key
    }).catch(() => {});
  }
};
