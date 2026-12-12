module.exports = {
  name: "hidetag",
  aliases: [],
  category: "group",
  description: "Silently mention everyone without showing their tags in the text",
  permission: "admin",
  groupOnly: true,
  cooldown: 10,
  handler: async (ctx) => {
    const meta = await ctx.sock.groupMetadata(ctx.chatId);
    const mentions = meta.participants.map((p) => p.id);
    const text = ctx.args.join(" ") || " ";
    await ctx.sock.sendMessage(ctx.chatId, { text, mentions });
  }
};
