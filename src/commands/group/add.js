module.exports = {
  name: "add",
  aliases: [],
  category: "group",
  description: "Add a member to the group by phone number — bot must be admin",
  permission: "admin",
  groupOnly: true,
  cooldown: 5,
  handler: async (ctx) => {
    const number = (ctx.args[0] || "").replace(/[^0-9]/g, "");
    if (!number) return ctx.reply("Usage: .add <phonenumber>");
    try {
      const res = await ctx.sock.groupParticipantsUpdate(ctx.chatId, [`${number}@s.whatsapp.net`], "add");
      const status = res?.[0]?.status;
      if (status === "200") await ctx.reply(`✅ Added ${number} to the group`);
      else await ctx.reply(`❌ WhatsApp did not allow adding ${number} (status ${status}). They may need to be invited via link instead.`);
    } catch (e) {
      await ctx.reply(`❌ WhatsApp rejected this operation: ${e.message}`);
    }
  }
};
