function authenticateRole(...allowedRoles) {
  return (req, res, next) => {
    console.log(new Date().toLocaleTimeString("en-GB"), "[authenticateRole] authenticateRole");
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ success: false, error: "Forbidden: insufficient role" });
    }
    next();
  };
}

module.exports = authenticateRole;