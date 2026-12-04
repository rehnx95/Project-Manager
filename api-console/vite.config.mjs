import { fileURLToPath } from "node:url";

const apiTarget = process.env.API_URL || "http://127.0.0.1:9000";
const apiPaths = ["/users", "/projects", "/tasks", "/dashboard", "/database"];

export default {
  root: fileURLToPath(new URL(".", import.meta.url)),
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    proxy: Object.fromEntries(apiPaths.map((path) => [path, apiTarget])),
  },
};
