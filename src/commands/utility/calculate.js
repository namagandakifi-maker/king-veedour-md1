module.exports = {
  name: "calculate",
  aliases: ["calc"],
  category: "utility",
  description: "Evaluate a math expression: .calc 2+2*5",
  permission: "all",
  cooldown: 2,
  handler: async (ctx) => {
    const expr = ctx.args.join(" ");
    if (!expr) return ctx.reply("Usage: .calc <expression>");
    if (!/^[0-9+\-*/().\s%]+$/.test(expr)) return ctx.reply("Only numbers and + - * / ( ) % are allowed");
    try {
      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${expr})`)();
      await ctx.reply(`🧮 ${expr} = ${result}`);
    } catch {
      await ctx.reply("Invalid expression");
    }
  }
};
