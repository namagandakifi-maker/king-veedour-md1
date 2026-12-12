module.exports = {
  name: "removesudo",
  aliases: [],
  category: "owner",
  description: "Revoke sudo/co-owner permissions from a number",
  permission: "owner",
  cooldown: 3,
  handler: async (ctx) => {
    const number = (ctx.args[0] || "").replace(/[^0-9]/g, "");
    if (!number) return ctx.reply("Usage: .removesudo <number>");
    ctx.db.data.sudo = ctx.db.data.sudo.filter((n) => n !== number);
    await ctx.db.write();
    await ctx.reply(`✅ ${number} removed from sudo list`);
  }
};
