import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  site: process.env.SITE_URL || "https://ankit-kotnala.github.io",
  base: process.env.DISHASTACK_BASE || "/",
});
