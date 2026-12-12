import { defineConfig } from "cypress";

// Local:  npm run dev, then npm run cy:open
// Live:   CYPRESS_BASE_URL=https://your-site.vercel.app npm run cy:run
export default defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:5173",
    video: true,
    defaultCommandTimeout: 10000
  }
});
