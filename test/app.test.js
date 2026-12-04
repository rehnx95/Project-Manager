const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");

test("API app returns standard errors and serves owner access without frontend pages", async (t) => {
  const previousSecret = process.env.SECRET_KEY;
  process.env.SECRET_KEY = "test-owner-secret";
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    if (previousSecret === undefined) {
      delete process.env.SECRET_KEY;
    } else {
      process.env.SECRET_KEY = previousSecret;
    }
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const response = await fetch(`${baseUrl}/not-a-route`, {
    headers: { Accept: "application/json" },
  });
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    success: false,
    error: { code: "NOT_FOUND", message: "Route not found" },
  });

  const frontendPage = await fetch(`${baseUrl}/testing.html`, {
    headers: { Accept: "text/html" },
  });
  assert.equal(frontendPage.status, 404);
  assert.match(frontendPage.headers.get("content-type") || "", /application\/json/);

  const ownerAccess = await fetch(`${baseUrl}/testing/access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key: "test-owner-secret" }),
  });
  assert.equal(ownerAccess.status, 204);
  assert.match(ownerAccess.headers.get("set-cookie") || "", /testing_access=.*HttpOnly/);
});
