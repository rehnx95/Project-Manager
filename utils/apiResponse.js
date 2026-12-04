function codeForStatus(status) {
  const codes = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    408: "REQUEST_TIMEOUT",
    409: "CONFLICT",
    429: "TOO_MANY_REQUESTS",
    422: "UNPROCESSABLE_ENTITY",
    503: "SERVICE_UNAVAILABLE",
  };
  if (codes[status]) return codes[status];
  return status >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_FAILED";
}

function apiResponse(req, res, next) {
  const sendJson = res.json.bind(res);
  res.json = (body) => {
    if (
      body &&
      typeof body === "object" &&
      !Array.isArray(body) &&
      body.success === false
    ) {
      const raw = body.error;
      const message =
        raw && typeof raw === "object" && !Array.isArray(raw)
          ? raw.message
          : Array.isArray(raw)
            ? raw.join(", ")
            : raw;
      const error = {
        code:
          raw && typeof raw === "object" && !Array.isArray(raw)
            ? raw.code || codeForStatus(res.statusCode)
            : codeForStatus(res.statusCode),
        message: message || "Request failed",
      };
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        if (raw.details !== undefined) error.details = raw.details;
        if (raw.fields !== undefined) error.fields = raw.fields;
      }
      body = { ...body, error };
    }
    return sendJson(body);
  };
  next();
}

module.exports = { apiResponse, codeForStatus };
