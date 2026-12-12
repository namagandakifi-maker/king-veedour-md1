const riddles = [
  { q: "What has keys but can't open locks?", a: "A piano" },
  { q: "What has a head and tail but no body?", a: "A coin" },
  { q: "The more you take, the more you leave behind. What am I?", a: "Footsteps" }
];
module.exports = {
  name: "riddle",
  aliases: [],
  category: "fun",
  description: "Get a random riddle",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const r = riddles[Math.floor(Math.random() * riddles.length)];
    await ctx.reply(`🧩 ${r.q}\n\n(Reply .riddle again for another — answer: ${r.a})`);
  }
};
