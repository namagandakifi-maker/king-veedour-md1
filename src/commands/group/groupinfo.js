module.exports = {
  name: "groupinfo",
  aliases: ["ginfo"],
  category: "group",
  description: "Show information about the current group",
  permission: "all",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const meta = await ctx.sock.groupMetadata(ctx.chatId);
    await ctx.reply(
      `📋 *${meta.subject}*\n\n` +
      `ID: ${meta.id}\n` +
      `Members: ${meta.participants.length}\n` +
      `Created: ${new Date(meta.creation * 1000).toLocaleString()}\n` +
      `Description: ${meta.desc || "None"}`
    );
  }
};
