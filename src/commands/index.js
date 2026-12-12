/**
 * Plugin-based command manager.
 *
 * Every file in src/commands/<category>/*.js exports an object:
 * {
 *   name: "ping",
 *   aliases: ["p"],
 *   category: "general",
 *   description: "Check bot latency",
 *   permission: "all" | "admin" | "owner",
 *   groupOnly: false,
 *   privateOnly: false,
 *   cooldown: 3, // seconds
 *   handler: async (ctx) => { ... }
 * }
 *
 * New commands can be added at runtime from the dashboard (written to
 * data/custom-commands/<name>.js) without touching this loader or restarting
 * the whole app — call reload() after adding/removing a file.
 */
const fs = require("fs");
const path = require("path");
const { db, addLog } = require("../db/database");

const BUILTIN_DIR = __dirname;
const CUSTOM_DIR = path.join(__dirname, "../../data/custom-commands");
if (!fs.existsSync(CUSTOM_DIR)) fs.mkdirSync(CUSTOM_DIR, { recursive: true });

const CATEGORY_DIRS = ["general", "owner", "group", "security", "media", "downloader", "ai", "fun", "games", "utility"];

class CommandManager {
  constructor() {
    this.commands = new Map(); // name -> command object
    this.aliases = new Map(); // alias -> name
    this.cooldowns = new Map(); // `${cmd}:${user}` -> timestamp
  }

  load() {
    this.commands.clear();
    this.aliases.clear();
    let loaded = 0;

    for (const category of CATEGORY_DIRS) {
      const dir = path.join(BUILTIN_DIR, category);
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith(".js")) continue;
        try {
          delete require.cache[require.resolve(path.join(dir, file))];
          const cmd = require(path.join(dir, file));
          this.register(cmd);
          loaded++;
        } catch (e) {
          console.error(`Failed to load command ${category}/${file}:`, e.message);
        }
      }
    }

    // custom commands added via dashboard
    if (fs.existsSync(CUSTOM_DIR)) {
      for (const file of fs.readdirSync(CUSTOM_DIR)) {
        if (!file.endsWith(".js")) continue;
        try {
          delete require.cache[require.resolve(path.join(CUSTOM_DIR, file))];
          const cmd = require(path.join(CUSTOM_DIR, file));
          this.register(cmd);
          loaded++;
        } catch (e) {
          console.error(`Failed to load custom command ${file}:`, e.message);
        }
      }
    }

    return loaded;
  }

  register(cmd) {
    if (!cmd || !cmd.name || typeof cmd.handler !== "function") {
      throw new Error("Invalid command: must have name + handler");
    }
    this.commands.set(cmd.name, cmd);
    (cmd.aliases || []).forEach((a) => this.aliases.set(a, cmd.name));
  }

  get(name) {
    const realName = this.aliases.get(name) || name;
    return this.commands.get(realName);
  }

  list() {
    return [...this.commands.values()].map((c) => {
      const override = db.data.commandOverrides[c.name] || {};
      return {
        name: c.name,
        aliases: c.aliases || [],
        category: c.category || "general",
        description: c.description || "",
        permission: override.permission ?? c.permission ?? "all",
        groupOnly: override.groupOnly ?? c.groupOnly ?? false,
        privateOnly: override.privateOnly ?? c.privateOnly ?? false,
        cooldown: override.cooldown ?? c.cooldown ?? 3,
        enabled: override.enabled ?? true
      };
    });
  }

  isEnabled(name) {
    const override = db.data.commandOverrides[name];
    return override?.enabled !== false;
  }

  checkCooldown(name, userId) {
    const cmd = this.get(name);
    if (!cmd) return 0;
    const override = db.data.commandOverrides[name] || {};
    const cooldownSec = override.cooldown ?? cmd.cooldown ?? 3;
    const key = `${name}:${userId}`;
    const last = this.cooldowns.get(key) || 0;
    const remaining = cooldownSec * 1000 - (Date.now() - last);
    if (remaining > 0) return Math.ceil(remaining / 1000);
    this.cooldowns.set(key, Date.now());
    return 0;
  }

  count() {
    return this.commands.size;
  }

  async addCustomCommand({ name, description, category, aliases, permission, groupOnly, privateOnly, cooldown, responseText }) {
    if (!/^[a-z0-9_]+$/i.test(name)) throw new Error("Command name must be alphanumeric/underscore only");
    const filePath = path.join(CUSTOM_DIR, `${name}.js`);
    // custom commands added from the dashboard are simple text-responders by design
    // (no arbitrary code execution from untrusted dashboard input)
    const fileContents = `module.exports = {
  name: ${JSON.stringify(name)},
  aliases: ${JSON.stringify(aliases || [])},
  category: ${JSON.stringify(category || "custom")},
  description: ${JSON.stringify(description || "")},
  permission: ${JSON.stringify(permission || "all")},
  groupOnly: ${JSON.stringify(!!groupOnly)},
  privateOnly: ${JSON.stringify(!!privateOnly)},
  cooldown: ${Number(cooldown) || 3},
  handler: async (ctx) => {
    await ctx.reply(${JSON.stringify(responseText || "This command has no response configured yet.")});
  }
};
`;
    fs.writeFileSync(filePath, fileContents);
    this.load();
    await addLog("command", `Custom command added: ${name}`);
  }

  async deleteCustomCommand(name) {
    const filePath = path.join(CUSTOM_DIR, `${name}.js`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      this.load();
      await addLog("command", `Custom command deleted: ${name}`);
      return true;
    }
    return false;
  }
}

module.exports = new CommandManager();
