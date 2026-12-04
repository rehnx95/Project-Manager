import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiTarget = process.env.API_URL || `http://127.0.0.1:${process.env.PORT || 9000}`;

function spaNavigation(req) {
  if (req.method !== "GET" || !req.headers.accept?.includes("text/html")) return;
  const pathname = req.url.split("?")[0];
  if (
    pathname === "/projects" ||
    pathname === "/dashboard" ||
    /^\/projects\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(pathname) ||
    /^\/tasks\/[1-9]\d*\/?$/.test(pathname)
  ) {
    return "/index.html";
  }
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/users": apiTarget,
      "/projects": { target: apiTarget, bypass: spaNavigation },
      "/tasks": { target: apiTarget, bypass: spaNavigation },
      "/dashboard": { target: apiTarget, bypass: spaNavigation },
    },
  },
});
