import { defineConfig } from "vite";

// GitHub Pages serves project sites from /REPO-NAME/; Vercel and local use /
export default defineConfig({
  base: (process.env.BASE_PATH || "").replace(/\/$/, "") + "/",
});
