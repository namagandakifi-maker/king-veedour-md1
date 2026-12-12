module.exports = {
  name: "tagall",
  aliases: [],
  category: "group",
  description: "Mention every member of the group",
  permission: "admin",
  groupOnly: true,
  cooldown: 10,
  handler: async (ctx) => {
    const meta = await ctx.sock.groupMetadata(ctx.chatId);
    const mentions = meta.participants.map((p) => p.id);
    const text = ctx.args.join(" ") || "📢 Attention everyone!";
    await ctx.sock.sendMessage(ctx.chatId, {
      text: `${text}\n\n${mentions.map((m) => `@${m.split("@")[0]}`).join(" ")}`,
      mentions
    });
  }
};
