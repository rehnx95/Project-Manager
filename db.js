require("dotenv").config();
const { Pool } = require("pg");

const connectionString =
  process.env.POSTGRES_URL || process.env.DATABASE_URL || null;
const host = process.env.DB_HOST;

if (!connectionString && /^postgres(?:ql)?:\/\//i.test(host || "")) {
  throw new Error(
    "DB_HOST must contain only a hostname; use POSTGRES_URL for a PostgreSQL connection string.",
  );
}

const isLocal =
  !connectionString &&
  (!host || host === "localhost" || host === "127.0.0.1");

const ssl = isLocal
  ? false
  : {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
      ...(process.env.DB_SSL_CA
        ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n") }
        : {}),
    };

const poolConfig = connectionString
  ? { connectionString }
  : {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host,
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      database: process.env.DB_NAME,
    };

const pool = new Pool({
  ...poolConfig,
  max: process.env.VERCEL || process.env.VERCEL_ENV ? 1 : 10,
  ssl,
});

module.exports = pool;
