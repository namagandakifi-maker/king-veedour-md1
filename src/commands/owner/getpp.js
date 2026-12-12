module.exports = {
  name: "getpp",
  aliases: [],
  category: "owner",
  description: "Fetch a user's or group's profile picture (mention a user, or run in a group for its picture)",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const mentioned = ctx.msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0];
    const target = mentioned || ctx.chatId;
    try {
      const url = await ctx.sock.profilePictureUrl(target, "image");
      await ctx.sock.sendMessage(ctx.chatId, { image: { url }, caption: "📸 Profile picture" }, { quoted: ctx.msg });
    } catch {
      await ctx.reply("No profile picture found or it's private");
    }
  }
};
