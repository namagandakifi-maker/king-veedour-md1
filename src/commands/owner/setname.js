module.exports = {
  name: "setname",
  aliases: [],
  category: "owner",
  description: "Set the bot's WhatsApp display name",
  permission: "owner",
  cooldown: 10,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .setname <name>");
    await ctx.sock.updateProfileName(text);
    await ctx.reply("✅ Bot display name updated");
  }
};
