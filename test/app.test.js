const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");

test("API root links to the client while preserving API-only static hosting", async (t) => {
  const previousClientUrl = process.env.CLIENT_URL;
  process.env.CLIENT_URL = "http://client.example.test";
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    if (previousClientUrl === undefined) {
      delete process.env.CLIENT_URL;
    } else {
      process.env.CLIENT_URL = previousClientUrl;
    }
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const browserRoot = await fetch(baseUrl, {
    headers: { Accept: "text/html" },
    redirect: "manual",
  });
  assert.equal(browserRoot.status, 302);
  assert.equal(browserRoot.headers.get("location"), "http://client.example.test");

  const apiRoot = await fetch(baseUrl, {
    headers: { Accept: "application/json" },
  });
  assert.equal(apiRoot.status, 200);
  assert.deepEqual(await apiRoot.json(), {
    success: true,
    data: {
      service: "Project Manager API",
      client_url: "http://client.example.test",
    },
  });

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

  const removedOwnerAccess = await fetch(`${baseUrl}/testing/access`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(removedOwnerAccess.status, 404);
  assert.deepEqual(await removedOwnerAccess.json(), {
    success: false,
    error: { code: "NOT_FOUND", message: "Route not found" },
  });
});
