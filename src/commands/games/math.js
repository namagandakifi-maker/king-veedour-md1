module.exports = {
  name: "mathquiz",
  aliases: ["quickmath"],
  category: "games",
  description: "Get a random math question to solve",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const a = Math.floor(Math.random() * 50) + 1;
    const b = Math.floor(Math.random() * 50) + 1;
    const ops = ["+", "-", "*"];
    const op = ops[Math.floor(Math.random() * ops.length)];
    const answer = op === "+" ? a + b : op === "-" ? a - b : a * b;
    await ctx.reply(`➗ What is ${a} ${op} ${b}?\n\n(Answer: ${answer})`);
  }
};
