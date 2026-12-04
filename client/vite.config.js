import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.SC_SERVER_ORIGIN || "http://127.0.0.1:5050";
  return {
    plugins: [react()],
    server: { proxy: { "/api": target, "/auth": target } },
    test: { include: ["test/**/*.test.jsx"] }
  };
});
