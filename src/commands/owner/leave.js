module.exports = {
  name: "leave",
  aliases: [],
  category: "owner",
  description: "Make the bot leave the current group",
  permission: "owner",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    await ctx.reply("👋 Leaving this group...");
    await ctx.sock.groupLeave(ctx.chatId);
  }
};
