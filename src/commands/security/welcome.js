module.exports = {
  name: "welcome",
  aliases: [],
  category: "security",
  description: "Toggle welcome messages for new members, or set text with .welcome set <text>",
  permission: "admin",
  groupOnly: true,
  cooldown: 3,
  handler: async (ctx) => {
    const sub = ctx.args[0]?.toLowerCase();
    if (sub === "on" || sub === "off") {
      ctx.db.data.settings.welcomeEnabled = sub === "on";
      await ctx.db.write();
      return ctx.reply(`✅ Welcome messages are now ${sub.toUpperCase()}`);
    }
    if (sub === "set") {
      const text = ctx.args.slice(1).join(" ");
      if (!text) return ctx.reply("Usage: .welcome set <text, use @user for the new member's mention>");
      ctx.db.data.settings.welcomeMessage = text;
      await ctx.db.write();
      return ctx.reply("✅ Welcome message updated");
    }
    ctx.reply("Usage: .welcome on | .welcome off | .welcome set <text>");
  }
};
