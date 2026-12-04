const express = require("express");
const { ownerAccessRateLimit } = require("../middleware/rateLimits");
const authenticateOwner = require("../middleware/authenticateOwner");

const router = express.Router();

router.post("/testing/access", ownerAccessRateLimit, (req, res) => {
  const secret = process.env.SECRET_KEY;
  if (!secret) {
    return res.status(500).json({ success: false, error: "Server Misconfigured" });
  }
  if (!authenticateOwner.isValidSecret(req.body?.key, secret)) {
    return res.status(403).json({ success: false, error: "Forbidden: invalid key" });
  }
  const token = authenticateOwner.createAccessToken(secret);
  const secureCookie = req.secure ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `testing_access=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Max-Age=300; Path=/${secureCookie}`,
  );
  return res.status(204).send();
});

module.exports = router;
