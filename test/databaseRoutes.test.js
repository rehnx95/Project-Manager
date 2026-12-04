const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const databaseService = require("../services/databaseService");
const localSqlConsoleOnly = require("../middleware/localSqlConsoleOnly");
const databaseRoutes = require("../route/databaseRoutes");
const { apiResponse } = require("../utils/apiResponse");

test("database query endpoints work locally without an owner key", async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousVercel = process.env.VERCEL;
  const previousVercelEnv = process.env.VERCEL_ENV;
  const previousShowDatabase = databaseService.showDatabase;
  const previousListDemoQueries = databaseService.listDemoQueries;
  process.env.NODE_ENV = "test";
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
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
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
    if (previousVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = previousVercel;
    }
    if (previousVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = previousVercelEnv;
    }
  });

  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/database`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sqlQuery: "SELECT 1" }),
  });
  assert.equal(response.status, 200);
  const responseBody = await response.json();
  assert.deepEqual(responseBody.data.rows, [
    { sqlQuery: "SELECT 1" },
  ]);
  assert.equal(Object.hasOwn(responseBody, "value"), false);
  assert.equal(responseBody.success, true);

  const savedQueryResponse = await fetch(`${url}/queries`);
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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sqlQuery: "SELEC 1" }),
  });
  assert.equal(queryErrorResponse.status, 400);
  const queryErrorBody = await queryErrorResponse.json();
  assert.equal(
    queryErrorBody.error.message,
    'syntax error near "SELEC"',
  );
  assert.equal(queryErrorBody.error.code, "BAD_REQUEST");
});

test("database query endpoints are unavailable in production and on Vercel", async (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousVercel = process.env.VERCEL;
  const previousVercelEnv = process.env.VERCEL_ENV;
  const previousShowDatabase = databaseService.showDatabase;
  process.env.NODE_ENV = "production";
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  let queryExecuted = false;
  databaseService.showDatabase = async () => {
    queryExecuted = true;
    return { success: true, value: {} };
  };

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
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
    if (previousVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = previousVercel;
    }
    if (previousVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = previousVercelEnv;
    }
  });

  const address = server.address();
  const url = `http://127.0.0.1:${address.port}`;
  const deploymentEnvironments = [
    { nodeEnv: "production" },
    { nodeEnv: "test", vercel: "1" },
    { nodeEnv: "test", vercelEnv: "preview" },
  ];
  for (const environment of deploymentEnvironments) {
    process.env.NODE_ENV = environment.nodeEnv;
    if (environment.vercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = environment.vercel;
    }
    if (environment.vercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = environment.vercelEnv;
    }

    const queryResponse = await fetch(`${url}/database`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sqlQuery: "SELECT 1" }),
    });
    assert.equal(queryResponse.status, 404);
    assert.deepEqual(await queryResponse.json(), {
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    });

    const savedQueriesResponse = await fetch(`${url}/database/queries`);
    assert.equal(savedQueriesResponse.status, 404);
  }
  assert.equal(queryExecuted, false);
});

test("database query middleware rejects non-loopback clients", (t) => {
  const previousNodeEnv = process.env.NODE_ENV;
  const previousVercel = process.env.VERCEL;
  const previousVercelEnv = process.env.VERCEL_ENV;
  process.env.NODE_ENV = "test";
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  t.after(() => {
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
    if (previousVercel === undefined) {
      delete process.env.VERCEL;
    } else {
      process.env.VERCEL = previousVercel;
    }
    if (previousVercelEnv === undefined) {
      delete process.env.VERCEL_ENV;
    } else {
      process.env.VERCEL_ENV = previousVercelEnv;
    }
  });

  for (const remoteAddress of ["192.0.2.1", "::ffff:192.0.2.1"]) {
    let status;
    let body;
    let nextCalled = false;
    const response = {
      status(code) {
        status = code;
        return this;
      },
      json(value) {
        body = value;
        return this;
      },
    };

    localSqlConsoleOnly(
      { socket: { remoteAddress } },
      response,
      () => {
        nextCalled = true;
      },
    );

    assert.equal(status, 404);
    assert.deepEqual(body.error, {
      code: "NOT_FOUND",
      message: "Route not found",
    });
    assert.equal(nextCalled, false);
  }
});
