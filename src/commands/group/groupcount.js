module.exports = {
  name: "groupcount",
  aliases: ["membercount"],
  category: "group",
  description: "Show the number of members in the group",
  permission: "all",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const meta = await ctx.sock.groupMetadata(ctx.chatId);
    await ctx.reply(`👥 ${meta.participants.length} members in this group`);
  }
};
