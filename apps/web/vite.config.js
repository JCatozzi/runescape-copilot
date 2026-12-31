import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // three.js is large, but it loads separately after the page is usable.
  build: { chunkSizeWarningLimit: 800 },
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://127.0.0.1:3001" } },
});
