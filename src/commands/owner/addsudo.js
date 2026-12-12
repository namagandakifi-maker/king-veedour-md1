module.exports = {
  name: "addsudo",
  aliases: [],
  category: "owner",
  description: "Grant another number owner-level permissions",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const number = (ctx.args[0] || "").replace(/[^0-9]/g, "");
    if (!number) return ctx.reply("Usage: .addsudo <number>");
    if (!ctx.db.data.sudo.includes(number)) ctx.db.data.sudo.push(number);
    await ctx.db.write();
    await ctx.reply(`✅ ${number} added as sudo/co-owner`);
  }
};
