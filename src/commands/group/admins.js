module.exports = {
  name: "admins",
  aliases: ["listadmins"],
  category: "group",
  description: "List current group admins",
  permission: "all",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const meta = await ctx.sock.groupMetadata(ctx.chatId);
    const admins = meta.participants.filter((p) => p.admin);
    await ctx.reply(`👮 Admins:\n${admins.map((a) => `• ${a.id.split("@")[0]}`).join("\n")}`);
  }
};
