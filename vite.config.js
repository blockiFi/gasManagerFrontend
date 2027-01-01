import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from "path"
// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "node",
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-dom")) return "vendor-react-dom";
          if (id.includes("node_modules/react-router")) return "vendor-router";
          if (id.includes("node_modules/react/")) return "vendor-react";
          // Recharts is left out on purpose: forcing it into a named chunk also
          // pulled small shared helpers (clsx) into it, so every page, the
          // landing page included, preloaded ~400 KB of charting code. Rollup
          // now puts it in a chunk loaded only by pages that draw charts.
        },
      },
    },
  },
})
