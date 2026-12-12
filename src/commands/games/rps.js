module.exports = {
  name: "rps",
  aliases: ["rockpaperscissors"],
  category: "games",
  description: "Play rock-paper-scissors against the bot: .rps rock",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    const choices = ["rock", "paper", "scissors"];
    const user = ctx.args[0]?.toLowerCase();
    if (!choices.includes(user)) return ctx.reply("Usage: .rps rock | paper | scissors");
    const bot = choices[Math.floor(Math.random() * 3)];
    let result;
    if (user === bot) result = "It's a tie!";
    else if ((user === "rock" && bot === "scissors") || (user === "paper" && bot === "rock") || (user === "scissors" && bot === "paper")) result = "You win! 🎉";
    else result = "I win! 🤖";
    await ctx.reply(`You: ${user}\nBot: ${bot}\n\n${result}`);
  }
};
