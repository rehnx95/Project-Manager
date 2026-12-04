const test = require("node:test");
const assert = require("node:assert/strict");
const { z } = require("zod");
const {
  parsePathParam,
  sendValidationError,
} = require("../utils/controllerValidation");

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("path validation returns parsed values and a consistent 400 response", () => {
  const res = createResponse();
  const req = { params: { note_id: "12" } };
  assert.equal(parsePathParam(req, res, "note_id", z.coerce.number().int()), 12);

  assert.equal(parsePathParam(req, res, "missing_id", z.uuid()), null);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [{ path: ["missing_id"], message: "Invalid missing_id" }],
    },
  });
});

test("body validation returns every issue through the shared error shape", () => {
  const result = z
    .object({ name: z.string().min(1), email: z.email() })
    .safeParse({ name: "", email: "invalid" });
  const res = createResponse();

  sendValidationError(res, result);

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    success: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: result.error.issues.map((issue) => ({
        path: issue.path,
        message: issue.message,
      })),
    },
  });
});
