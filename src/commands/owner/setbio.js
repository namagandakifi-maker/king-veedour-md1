module.exports = {
  name: "setbio",
  aliases: [],
  category: "owner",
  description: "Set the bot's WhatsApp 'About' status text",
  permission: "owner",
  cooldown: 10,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .setbio <text>");
    await ctx.sock.updateProfileStatus(text);
    ctx.db.data.settings.statusText = text;
    await ctx.db.write();
    await ctx.reply("✅ Bot bio updated");
  }
};
