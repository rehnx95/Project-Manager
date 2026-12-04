function parsePathParam(req, res, paramName, schema) {
  const result = schema.safeParse(req.params[paramName]);
  if (!result.success) {
    sendValidationFailure(res, [
      { path: [paramName], message: `Invalid ${paramName}` },
    ]);
    return null;
  }
  return result.data;
}

function sendValidationFailure(res, details) {
  return res.status(400).json({
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details,
    },
  });
}

function sendValidationError(res, result) {
  return sendValidationFailure(
    res,
    result.error.issues.map((issue) => ({
      path: issue.path,
      message: issue.message,
    })),
  );
}

module.exports = {
  parsePathParam,
  sendValidationError,
  sendValidationFailure,
};
