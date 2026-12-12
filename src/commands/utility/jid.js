module.exports = {
  name: "jid",
  aliases: ["myjid"],
  category: "utility",
  description: "Show the current chat's WhatsApp JID",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    await ctx.reply(`🆔 Chat JID: ${ctx.chatId}\nYour number: ${ctx.senderNumber}`);
  }
};
