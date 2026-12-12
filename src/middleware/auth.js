const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "insecure_default_change_me";

function requireAuth(req, res, next) {
  const token = req.cookies?.kvm_token || (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "Not authenticated" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired session" });
  }
}

module.exports = { requireAuth, JWT_SECRET };
