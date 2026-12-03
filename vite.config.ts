import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  // Pages sets VITE_BASE=/arkham-horror-lcg/. Local dev and tests leave it unset and stay at /.
  base: process.env.VITE_BASE ?? "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: `${root}index.html`,
        studio: `${root}studio.html`,
      },
    },
  },
  server: { host: "0.0.0.0", port: 47231, strictPort: true },
  preview: { host: "0.0.0.0", port: 47231, strictPort: true },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
  },
});
