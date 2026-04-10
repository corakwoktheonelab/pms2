import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "0.0.0.0", port: 41005, strictPort: true },
  preview: { host: "0.0.0.0", port: 41005, strictPort: true },
  build: { sourcemap: true }
});

