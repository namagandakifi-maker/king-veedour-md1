module.exports = {
  name: "owner",
  aliases: [],
  category: "general",
  description: "Show the bot owner's contact info",
  permission: "all",
  cooldown: 5,
  handler: async (ctx) => {
    const s = ctx.db.data.settings;
    await ctx.sock.sendMessage(ctx.chatId, {
      contacts: {
        displayName: s.ownerName,
        contacts: [{ vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${s.ownerName}\nTEL;type=CELL;type=VOICE;waid=${s.ownerNumber}:+${s.ownerNumber}\nEND:VCARD` }]
      }
    }, { quoted: ctx.msg });
  }
};
