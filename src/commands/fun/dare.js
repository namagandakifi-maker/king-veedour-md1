const dares = ["Send your last photo in the gallery.", "Text your crush right now.", "Do 10 pushups.", "Sing a song in a voice note.", "Change your profile picture for an hour."];
module.exports = {
  name: "dare",
  aliases: [],
  category: "fun",
  description: "Get a random dare challenge",
  permission: "all",
  cooldown: 3,
  handler: async (ctx) => {
    await ctx.reply(`😈 Dare: ${dares[Math.floor(Math.random() * dares.length)]}`);
  }
};
