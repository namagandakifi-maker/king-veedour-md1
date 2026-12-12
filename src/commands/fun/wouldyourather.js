const questions = ["Would you rather be invisible or be able to fly?", "Would you rather have unlimited money or unlimited time?", "Would you rather live without music or without TV?"];
module.exports = {
  name: "wyr",
  aliases: ["wouldyourather"],
  category: "fun",
  description: "Get a random 'would you rather' question",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    await ctx.reply(`🤷 ${questions[Math.floor(Math.random() * questions.length)]}`);
  }
};
