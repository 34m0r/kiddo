import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Read .env / .env.local from the repo root so both apps share one config.
export default defineConfig({ plugins: [react()], envDir: "../.." });
