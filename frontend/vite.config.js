import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite's --open option uses Chrome when npm start launches the frontend.
process.env.BROWSER =
  process.platform === "darwin" ? "Google Chrome" : "chrome";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Forward /api requests to the backend server
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
