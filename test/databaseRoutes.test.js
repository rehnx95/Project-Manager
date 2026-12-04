const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const databaseService = require("../services/databaseService");
const authenticateOwner = require("../middleware/authenticateOwner");
const databaseRoutes = require("../route/databaseRoutes");
const { apiResponse } = require("../utils/apiResponse");

test("database query endpoint accepts owner access without a bearer token", async (t) => {
  const previousSecret = process.env.SECRET_KEY;
  const previousShowDatabase = databaseService.showDatabase;
  const previousListDemoQueries = databaseService.listDemoQueries;
  process.env.SECRET_KEY = "test-owner-secret";
  databaseService.showDatabase = async (sqlQuery) => ({
    success: true,
    value: { rows: [{ sqlQuery }], rowCount: 1, command: "SELECT" },
  });
  databaseService.listDemoQueries = async () => ({
    success: true,
    value: [{ id: 1, label: "Example", query: "SELECT 1" }],
  });

  const app = express();
  app.use(apiResponse);
  app.use(express.json());
  app.use(databaseRoutes);
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    databaseService.showDatabase = previousShowDatabase;
    databaseService.listDemoQueries = previousListDemoQueries;
    if (previousSecret === undefined) {
      delete process.env.SECRET_KEY;
    } else {
      process.env.SECRET_KEY = previousSecret;
    }
  });

  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/database`;
  const ownerCookie = `testing_access=${authenticateOwner.createAccessToken(
    process.env.SECRET_KEY,
  )}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: ownerCookie,
    },
    body: JSON.stringify({ sqlQuery: "SELECT 1" }),
  });
  assert.equal(response.status, 200);
  const responseBody = await response.json();
  assert.deepEqual(responseBody.data.rows, [
    { sqlQuery: "SELECT 1" },
  ]);
  assert.equal(Object.hasOwn(responseBody, "value"), false);
  assert.equal(responseBody.success, true);

  const savedQueryResponse = await fetch(`${url}/queries`, {
    headers: { Cookie: ownerCookie },
  });
  assert.equal(savedQueryResponse.status, 200);
  const savedQueryBody = await savedQueryResponse.json();
  assert.equal(savedQueryBody.data[0].query, "SELECT 1");
  assert.equal(Object.hasOwn(savedQueryBody, "value"), false);

  databaseService.showDatabase = async () => {
    throw Object.assign(new Error('syntax error near "SELEC"'), {
      code: "42601",
    });
  };
  const queryErrorResponse = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: ownerCookie,
    },
    body: JSON.stringify({ sqlQuery: "SELEC 1" }),
  });
  assert.equal(queryErrorResponse.status, 400);
  const queryErrorBody = await queryErrorResponse.json();
  assert.equal(
    queryErrorBody.error.message,
    'syntax error near "SELEC"',
  );
  assert.equal(queryErrorBody.error.code, "BAD_REQUEST");

  const unauthenticatedResponse = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sqlQuery: "SELECT 1" }),
  });
  assert.equal(unauthenticatedResponse.status, 401);
  assert.deepEqual((await unauthenticatedResponse.json()).error, {
    code: "UNAUTHORIZED",
    message: "No owner access granted",
  });
});
