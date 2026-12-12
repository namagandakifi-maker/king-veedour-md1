const express = require("express");
const { db, addLog } = require("../../db/database");
const commandManager = require("../../commands");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  const { category, search } = req.query;
  let list = commandManager.list();
  if (category) list = list.filter((c) => c.category === category);
  if (search) list = list.filter((c) => c.name.includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()));
  res.json({ total: commandManager.count(), commands: list });
});

router.post("/", async (req, res) => {
  try {
    await commandManager.addCustomCommand(req.body);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/:name", async (req, res) => {
  const ok = await commandManager.deleteCustomCommand(req.params.name);
  if (!ok) return res.status(404).json({ error: "Custom command not found (built-in commands can be disabled, not deleted)" });
  res.json({ success: true });
});

router.patch("/:name", async (req, res) => {
  const { name } = req.params;
  if (!commandManager.get(name)) return res.status(404).json({ error: "Command not found" });
  db.data.commandOverrides[name] = { ...db.data.commandOverrides[name], ...req.body };
  await db.write();
  await addLog("command", `${name} settings updated: ${JSON.stringify(req.body)}`);
  res.json({ success: true });
});

module.exports = router;
