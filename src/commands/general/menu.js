function formatUptime(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}h ${m}m`;
}

module.exports = {
  name: "menu",
  aliases: ["help", "allmenu"],
  category: "general",
  description: "Show the full command menu, organized by category",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const commandManager = require("../index");
    const whatsapp = require("../../whatsapp/connection");
    const s = ctx.db.data.settings;
    const all = commandManager.list().filter((c) => c.enabled);

    const byCategory = {};
    for (const c of all) {
      byCategory[c.category] = byCategory[c.category] || [];
      byCategory[c.category].push(c);
    }

    let menuText =
      `╭─〔 👑 ${s.botName} 〕─╮\n` +
      `│ ⚡ COMMAND MENU\n` +
      `│ 👤 Owner: ${s.ownerName}\n` +
      `│ 📦 ${all.length} commands\n` +
      `│ 🔤 Prefix: ${s.prefix}  •  ⚙️ ${s.mode.toUpperCase()}\n` +
      `│ ⏱️ Uptime: ${formatUptime(whatsapp.getUptimeMs())}\n` +
      `╰─〔 FAST • STABLE • POWERFUL 〕─╯\n\n`;

    for (const [category, cmds] of Object.entries(byCategory)) {
      menuText += `╭─〔 ✦ ${category.toUpperCase()} · ${cmds.length} 〕─╮\n`;
      for (const c of cmds) {
        menuText += `│ ${s.prefix}${c.name}\n`;
      }
      menuText += `╰─〔 ${category.toUpperCase()} 〕─╯\n\n`;
    }

    if (s.botPicture) {
      await ctx.sock.sendMessage(ctx.chatId, { image: { url: s.botPicture }, caption: menuText }, { quoted: ctx.msg });
    } else {
      await ctx.reply(menuText);
    }
  }
};
