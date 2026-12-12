module.exports = {
  name: "report",
  aliases: ["bug"],
  category: "general",
  description: "Report a bug or issue to the bot owner",
  permission: "all",
  cooldown: 30,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .report <describe the issue>");
    await ctx.db.write();
    const { addLog } = require("../../db/database");
    await addLog("report", `From ${ctx.senderNumber}: ${text}`);
    await ctx.reply("✅ Thanks, your report has been logged for the owner to review.");
  }
};
