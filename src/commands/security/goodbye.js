module.exports = {
  name: "goodbye",
  aliases: [],
  category: "security",
  description: "Toggle goodbye messages for leaving members, or set text with .goodbye set <text>",
  permission: "admin",
  groupOnly: true,
  cooldown: 3,
  handler: async (ctx) => {
    const sub = ctx.args[0]?.toLowerCase();
    if (sub === "on" || sub === "off") {
      ctx.db.data.settings.goodbyeEnabled = sub === "on";
      await ctx.db.write();
      return ctx.reply(`✅ Goodbye messages are now ${sub.toUpperCase()}`);
    }
    if (sub === "set") {
      const text = ctx.args.slice(1).join(" ");
      if (!text) return ctx.reply("Usage: .goodbye set <text, use @user for the leaving member's mention>");
      ctx.db.data.settings.goodbyeMessage = text;
      await ctx.db.write();
      return ctx.reply("✅ Goodbye message updated");
    }
    ctx.reply("Usage: .goodbye on | .goodbye off | .goodbye set <text>");
  }
};
