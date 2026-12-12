const words = ["javascript", "whatsapp", "developer", "keyboard", "internet"];
module.exports = {
  name: "hangman",
  aliases: [],
  category: "games",
  description: "Start a simple hangman round (word revealed with blanks)",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const word = words[Math.floor(Math.random() * words.length)];
    const masked = word.replace(/[a-z]/gi, "_ ").trim();
    await ctx.reply(`🔤 Hangman word (${word.length} letters):\n${masked}\n\nReply with your guess as a new message using any command prefix feature you build on top of this.`);
  }
};
