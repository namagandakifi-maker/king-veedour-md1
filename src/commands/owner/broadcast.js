module.exports = {
  name: "broadcast",
  aliases: ["bc"],
  category: "owner",
  description: "Send a message to all groups the bot is in (owner only)",
  permission: "owner",
  cooldown: 30,
  handler: async (ctx) => {
    const text = ctx.args.join(" ");
    if (!text) return ctx.reply("Usage: .broadcast <message>");
    const groups = await ctx.sock.groupFetchAllParticipating();
    const ids = Object.keys(groups);
    let sent = 0;
    for (const id of ids) {
      try {
        await ctx.sock.sendMessage(id, { text: `📢 *Broadcast from owner:*\n\n${text}` });
        sent++;
      } catch {}
    }
    await ctx.reply(`✅ Broadcast sent to ${sent}/${ids.length} groups`);
  }
};
