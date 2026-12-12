const os = require("os");
module.exports = {
  name: "botinfo",
  aliases: ["about"],
  category: "general",
  description: "Show bot and server information",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const commandManager = require("../index");
    const s = ctx.db.data.settings;
    await ctx.reply(
      `🤖 *${s.botName}*\n` +
      `Version: ${s.version}\n` +
      `Owner: ${s.ownerName}\n` +
      `Commands loaded: ${commandManager.count()}\n` +
      `Node.js: ${process.version}\n` +
      `Platform: ${os.platform()} ${os.arch()}\n` +
      `Built with Baileys + Express`
    );
  }
};
