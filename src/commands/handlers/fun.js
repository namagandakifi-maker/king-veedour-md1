/**
 * FUN / GAMES category handlers. All logic is real (local computation),
 * nothing here pretends to call an external service it doesn't actually call.
 */
const { registerHandler } = require('../registry');

const jokes = [
  "Why don't programmers like nature? It has too many bugs.",
  "I told my computer I needed a break, and it said no problem — it would go to sleep too.",
  "Why do Java developers wear glasses? Because they don't C#.",
  "A SQL query walks into a bar, walks up to two tables and asks: 'Can I join you?'",
  "There are 10 types of people: those who understand binary and those who don't.",
];

const factsList = [
  "Honey never spoils — archaeologists have found 3000-year-old honey in Egyptian tombs that's still edible.",
  "A group of flamingos is called a 'flamboyance'.",
  "Octopuses have three hearts and blue blood.",
  "Bananas are berries, but strawberries aren't.",
  "The Eiffel Tower can grow taller in summer due to thermal expansion.",
];

registerHandler('fun.joke', async (ctx) => {
  await ctx.reply(jokes[Math.floor(Math.random() * jokes.length)]);
});

registerHandler('fun.fact', async (ctx) => {
  await ctx.reply(`💡 ${factsList[Math.floor(Math.random() * factsList.length)]}`);
});

registerHandler('fun.coinflip', async (ctx) => {
  await ctx.reply(Math.random() < 0.5 ? '🪙 Heads!' : '🪙 Tails!');
});

registerHandler('fun.dice', async (ctx) => {
  await ctx.reply(`🎲 You rolled a ${1 + Math.floor(Math.random() * 6)}`);
});

registerHandler('fun.rps', async (ctx) => {
  const choices = ['rock', 'paper', 'scissors'];
  const user = (ctx.args[0] || '').toLowerCase();
  if (!choices.includes(user)) return ctx.reply('Usage: .rps rock|paper|scissors');
  const bot = choices[Math.floor(Math.random() * 3)];
  let result;
  if (user === bot) result = "It's a tie!";
  else if (
    (user === 'rock' && bot === 'scissors') ||
    (user === 'paper' && bot === 'rock') ||
    (user === 'scissors' && bot === 'paper')
  ) result = 'You win!';
  else result = 'I win!';
  await ctx.reply(`You: ${user}\nMe: ${bot}\n${result}`);
});

registerHandler('fun.quote', async (ctx) => {
  const quotes = [
    '"The only way to do great work is to love what you do."',
    '"Simplicity is the ultimate sophistication."',
    '"Stay hungry, stay foolish."',
  ];
  await ctx.reply(quotes[Math.floor(Math.random() * quotes.length)]);
});
