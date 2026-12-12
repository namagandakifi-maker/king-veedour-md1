module.exports = {
  name: "restart",
  aliases: [],
  category: "owner",
  description: "Restart the bot process (requires a process manager like PM2/Render to bring it back)",
  permission: "owner",
  cooldown: 10,
  handler: async (ctx) => {
    await ctx.reply("🔄 Restarting bot process...");
    const { addLog } = require("../../db/database");
    await addLog("system", `Restart triggered by ${ctx.senderNumber}`);
    setTimeout(() => process.exit(0), 1000); // PM2/Render restarts the process
  }
};
