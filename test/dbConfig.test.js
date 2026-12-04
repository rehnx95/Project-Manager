const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const dbModulePath = path.resolve(__dirname, "../db.js");
const loadPoolOptionsScript = `
  const Module = require("node:module");
  const originalLoad = Module._load;
  let poolOptions;
  Module._load = function (request, parent, isMain) {
    if (request === "pg") {
      return {
        Pool: class {
          constructor(options) {
            poolOptions = options;
          }
        },
      };
    }
    return originalLoad.call(this, request, parent, isMain);
  };
  require(${JSON.stringify(dbModulePath)});
  process.stdout.write(JSON.stringify(poolOptions));
`;

function runDatabaseModule(environment = {}) {
  return spawnSync(process.execPath, ["-e", loadPoolOptionsScript], {
    encoding: "utf8",
    env: {
      ...process.env,
      POSTGRES_URL: "",
      DATABASE_URL: "",
      DB_HOST: "",
      DB_USER: "",
      DB_PASSWORD: "",
      DB_PORT: "",
      DB_NAME: "",
      VERCEL: "",
      VERCEL_ENV: "",
      ...environment,
    },
  });
}

function loadPoolOptions(environment) {
  const result = runDatabaseModule(environment);
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("Supabase connection URL configures TLS and a single Vercel connection", () => {
  const connectionString =
    "postgresql://postgres.project-ref:example-password@pooler.example.com:6543/postgres?workaround=supabase-pooler.vercel";
  const options = loadPoolOptions({
    POSTGRES_URL: connectionString,
    DB_HOST: "localhost",
    VERCEL: "1",
  });

  assert.equal(options.connectionString, connectionString);
  assert.equal(options.max, 1);
  assert.deepEqual(options.ssl, { rejectUnauthorized: true });
  assert.equal(Object.hasOwn(options, "host"), false);
});

test("DATABASE_URL is accepted when POSTGRES_URL is not set", () => {
  const connectionString =
    "postgresql://postgres.project-ref:example-password@pooler.example.com:6543/postgres";
  const options = loadPoolOptions({
    DATABASE_URL: connectionString,
    VERCEL_ENV: "production",
  });

  assert.equal(options.connectionString, connectionString);
  assert.equal(options.max, 1);
});

test("individual DB settings remain supported outside Vercel", () => {
  const options = loadPoolOptions({
    DB_HOST: "localhost",
    DB_USER: "local-user",
    DB_PASSWORD: "local-password",
    DB_PORT: "5434",
    DB_NAME: "local-db",
  });

  assert.equal(options.host, "localhost");
  assert.equal(options.user, "local-user");
  assert.equal(options.password, "local-password");
  assert.equal(options.port, 5434);
  assert.equal(options.database, "local-db");
  assert.equal(options.ssl, false);
  assert.equal(options.max, 10);
});

test("a full connection URL in DB_HOST gives an actionable configuration error", () => {
  const result = runDatabaseModule({
    DB_HOST: "postgresql://postgres:example-password@db.example.com/postgres",
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /DB_HOST must contain only a hostname/);
});
