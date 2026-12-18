import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Read .env / .env.local from the repo root so both apps share one config.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: "../..",
  build: { chunkSizeWarningLimit: 2000 },
});
