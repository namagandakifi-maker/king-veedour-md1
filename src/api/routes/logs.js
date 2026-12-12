const express = require("express");
const { db } = require("../../db/database");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", (req, res) => {
  const { type, search, limit } = req.query;
  let logs = db.data.logs;
  if (type) logs = logs.filter((l) => l.type === type);
  if (search) logs = logs.filter((l) => l.message.toLowerCase().includes(search.toLowerCase()));
  res.json(logs.slice(0, Number(limit) || 200));
});

module.exports = router;
