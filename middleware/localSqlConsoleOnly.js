function isLoopback(address = "") {
  return address === "127.0.0.1" || address === "::1" || address.startsWith("::ffff:127.");
}

function localSqlConsoleOnly(req, res, next) {
  const isDeployed =
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV);

  if (isDeployed || !isLoopback(req.socket.remoteAddress)) {
    return res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    });
  }

  return next();
}

module.exports = localSqlConsoleOnly;
