const { spawn, spawnSync } = require("node:child_process");
const { existsSync } = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

const root = path.resolve(__dirname, "..");
const client = path.join(root, "client");
const viteCli = path.join(client, "node_modules", "vite", "bin", "vite.js");
const config = path.join(__dirname, "vite.config.mjs");

dotenv.config({ path: path.join(root, ".env") });

if (!existsSync(viteCli)) {
  if (!process.env.npm_execpath) {
    console.error("Client dependencies are missing. Run `npm run client:install` once.");
    process.exit(1);
  }
  console.log("Installing client dependencies...");
  const install = spawnSync(
    process.execPath,
    [process.env.npm_execpath, "install", "--prefix", client],
    { cwd: root, stdio: "inherit" },
  );
  if (install.error) throw install.error;
  if (install.status !== 0 || !existsSync(viteCli)) {
    process.exit(install.status || 1);
  }
}

const apiTarget = process.env.API_URL || `http://127.0.0.1:${process.env.PORT || 9000}`;
const consoleEnv = { ...process.env, API_URL: apiTarget };
const children = [];
let stopping = false;
let exitCode = 0;

function stopAll(code = 0) {
  if (stopping) return;
  stopping = true;
  exitCode = code;
  children.forEach((child) => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  });
}

function checkFinished() {
  if (children.length && children.every((child) => child.exitCode !== null || child.signalCode !== null)) {
    process.exitCode = exitCode;
  }
}

function startChild(name, args, env = process.env) {
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  children.push(child);
  child.once("error", (error) => {
    console.error(`${name} could not start: ${error.message}`);
    stopAll(1);
    checkFinished();
  });
  child.once("close", (code, signal) => {
    if (!stopping) {
      console.error(`${name} stopped unexpectedly (${signal || code}).`);
      stopAll(code || 1);
    }
    checkFinished();
  });
}

async function apiIsRunning(url) {
  try {
    const response = await fetch(new URL("/", url), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(1200),
    });
    const body = await response.json();
    return response.ok && body?.data?.service === "Project Manager API";
  } catch {
    return false;
  }
}

async function start() {
  const apiUrl = new URL(apiTarget);
  const isLocalApi = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(apiUrl.hostname);
  const apiReady = await apiIsRunning(apiTarget);

  if (apiReady) {
    console.log(`Using API already running at ${apiTarget}`);
  } else if (isLocalApi) {
    const port = apiUrl.port || process.env.PORT || "9000";
    console.log(`Starting API server at http://127.0.0.1:${port}`);
    startChild("API server", [path.join(root, "app.js")], {
      ...process.env,
      PORT: port,
    });
  } else {
    console.warn(`Could not verify the configured API at ${apiTarget}; starting the console anyway.`);
  }

  startChild("API console", [viteCli, "--config", config], consoleEnv);
}

process.once("SIGINT", () => stopAll(0));
process.once("SIGTERM", () => stopAll(0));

start().catch((error) => {
  console.error(`Could not start the API console: ${error.message}`);
  stopAll(1);
});
