import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const api = path.resolve(import.meta.dirname, "../api");
const target = "http://localhost:8800";

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@shared": api } }, // constants.js and services/dates.js
  server: {
    port: 5173,
    strictPort: true, // APP_URL and Google sign-in depend on this port
    fs: { allow: [".", path.join(api, "constants.js"), path.join(api, "services/dates.js")] },
    proxy: { "/api": target, "/uploads": target },
  },
});
