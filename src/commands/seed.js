/**
 * Seeds the commands table with the built-in command set on first run.
 * Safe to call on every boot - uses INSERT OR IGNORE by name.
 */
const { db, addLog } = require('../db/database');

const SEED_COMMANDS = [
  // GENERAL
  { name: 'ping', description: 'Check if the bot is responsive', category: 'GENERAL', handler_key: 'general.ping', permission: 'all', scope: 'both' },
  { name: 'alive', description: 'Show bot alive status', category: 'GENERAL', handler_key: 'general.alive', permission: 'all', scope: 'both' },
  { name: 'menu', description: 'Show the full command menu', category: 'GENERAL', handler_key: 'general.menu', permission: 'all', scope: 'both' },
  { name: 'help', description: 'Get help on a command', category: 'GENERAL', handler_key: 'general.help', permission: 'all', scope: 'both' },
  { name: 'runtime', description: 'Show bot and server runtime', category: 'GENERAL', handler_key: 'general.runtime', permission: 'all', scope: 'both' },
  { name: 'owner', description: "Send the owner's contact card", category: 'GENERAL', handler_key: 'general.owner', permission: 'all', scope: 'both' },
  { name: 'prefix', description: 'Show the current command prefix', category: 'GENERAL', handler_key: 'general.prefix', permission: 'all', scope: 'both' },

  // OWNER
  { name: 'setprefix', description: 'Change the command prefix', category: 'OWNER', handler_key: 'owner.setprefix', permission: 'owner', scope: 'both' },
  { name: 'setbotname', description: 'Change the bot display name', category: 'OWNER', handler_key: 'owner.setbotname', permission: 'owner', scope: 'both' },
  { name: 'broadcast', description: 'Broadcast a message to all groups the bot is in', category: 'OWNER', handler_key: 'owner.broadcast', permission: 'owner', scope: 'both' },
  { name: 'block', description: 'Block a number', category: 'OWNER', handler_key: 'owner.block', permission: 'owner', scope: 'both' },
  { name: 'unblock', description: 'Unblock a number', category: 'OWNER', handler_key: 'owner.unblock', permission: 'owner', scope: 'both' },

  // GROUP / ADMIN / MODERATION
  { name: 'groupinfo', description: 'Show group information', category: 'GROUP', handler_key: 'group.groupinfo', permission: 'all', scope: 'group' },
  { name: 'admins', description: 'List group admins', category: 'GROUP', handler_key: 'group.admins', permission: 'all', scope: 'group' },
  { name: 'tagall', description: 'Tag all group members', category: 'GROUP', handler_key: 'group.tagall', permission: 'admin', scope: 'group' },
  { name: 'promote', description: 'Promote a member to admin', category: 'ADMIN', handler_key: 'group.promote', permission: 'admin', scope: 'group' },
  { name: 'demote', description: 'Demote an admin to member', category: 'ADMIN', handler_key: 'group.demote', permission: 'admin', scope: 'group' },
  { name: 'add', description: 'Add a member by number', category: 'ADMIN', handler_key: 'group.add', permission: 'admin', scope: 'group' },
  { name: 'remove', description: 'Remove a member', category: 'ADMIN', handler_key: 'group.remove', permission: 'admin', scope: 'group' },
  { name: 'setname', description: 'Change the group name', category: 'ADMIN', handler_key: 'group.setname', permission: 'admin', scope: 'group' },
  { name: 'setdesc', description: 'Change the group description', category: 'ADMIN', handler_key: 'group.setdesc', permission: 'admin', scope: 'group' },
  { name: 'lock', description: 'Only admins can message', category: 'ADMIN', handler_key: 'group.lock', permission: 'admin', scope: 'group' },
  { name: 'unlock', description: 'Everyone can message again', category: 'ADMIN', handler_key: 'group.unlock', permission: 'admin', scope: 'group' },
  { name: 'invitelink', description: 'Get the group invite link', category: 'ADMIN', handler_key: 'group.invitelink', permission: 'admin', scope: 'group' },
  { name: 'antilink', description: 'Toggle anti-link protection', category: 'MODERATION', handler_key: 'group.antilink', permission: 'admin', scope: 'group' },

  // MEDIA / STICKER
  { name: 'sticker', description: 'Convert image/video to sticker', category: 'STICKER', handler_key: 'media.sticker', permission: 'all', scope: 'both' },
  { name: 'toimg', description: 'Convert sticker to image', category: 'IMAGE', handler_key: 'media.toimg', permission: 'all', scope: 'both' },
  { name: 'take', description: 'Re-pack a sticker', category: 'STICKER', handler_key: 'media.take', permission: 'all', scope: 'both' },

  // FUN / GAMES
  { name: 'joke', description: 'Get a random joke', category: 'FUN', handler_key: 'fun.joke', permission: 'all', scope: 'both' },
  { name: 'fact', description: 'Get a random fact', category: 'FUN', handler_key: 'fun.fact', permission: 'all', scope: 'both' },
  { name: 'coinflip', description: 'Flip a coin', category: 'GAMES', handler_key: 'fun.coinflip', permission: 'all', scope: 'both' },
  { name: 'dice', description: 'Roll a dice', category: 'GAMES', handler_key: 'fun.dice', permission: 'all', scope: 'both' },
  { name: 'rps', description: 'Rock paper scissors', category: 'GAMES', handler_key: 'fun.rps', permission: 'all', scope: 'both' },
  { name: 'quote', description: 'Get an inspirational quote', category: 'FUN', handler_key: 'fun.quote', permission: 'all', scope: 'both' },

  // UTILITY
  { name: 'calc', description: 'Calculate a math expression', category: 'UTILITY', handler_key: 'utility.calc', permission: 'all', scope: 'both' },
  { name: 'time', description: 'Show current time', category: 'UTILITY', handler_key: 'utility.time', permission: 'all', scope: 'both' },
  { name: 'jid', description: 'Show JID info', category: 'UTILITY', handler_key: 'utility.jid', permission: 'all', scope: 'both' },
  { name: 'translate', description: 'Translate text (requires API)', category: 'UTILITY', handler_key: 'utility.translate', permission: 'all', scope: 'both' },

  // AI
  { name: 'ai', description: 'Ask the configured AI provider', category: 'AI', handler_key: 'ai.ai', permission: 'all', scope: 'both', cooldown_ms: 5000 },

  // DOWNLOADER / SEARCH
  { name: 'ytdl', description: 'Download from YouTube (requires API)', category: 'DOWNLOADER', handler_key: 'downloader.ytdl', permission: 'all', scope: 'both', cooldown_ms: 10000 },
  { name: 'search', description: 'Web search (requires API)', category: 'SEARCH', handler_key: 'search.search', permission: 'all', scope: 'both', cooldown_ms: 5000 },
];

function seedCommands() {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO commands (name, description, category, aliases, permission, scope, enabled, cooldown_ms, handler_key, config, is_builtin)
    VALUES (@name, @description, @category, '[]', @permission, @scope, 1, @cooldown_ms, @handler_key, '{}', 1)
  `);
  let count = 0;
  const tx = db.transaction((cmds) => {
    for (const cmd of cmds) {
      const info = insert.run({ cooldown_ms: 0, ...cmd });
      if (info.changes > 0) count += 1;
    }
  });
  tx(SEED_COMMANDS);
  if (count > 0) addLog('info', 'system', `Seeded ${count} built-in commands`);
  return count;
}

module.exports = { seedCommands, SEED_COMMANDS };
