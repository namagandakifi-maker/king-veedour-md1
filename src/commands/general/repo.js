module.exports = {
  name: "repo",
  aliases: ["github", "sc"],
  category: "general",
  description: "Show the bot's source repository link, if configured",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const url = process.env.REPO_URL || "Not configured — set REPO_URL in Settings";
    await ctx.reply(`📦 Source code: ${url}`);
  }
};
