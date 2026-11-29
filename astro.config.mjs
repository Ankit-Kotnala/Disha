import { defineConfig } from "astro/config";

export default defineConfig({
  output: "static",
  trailingSlash: "always",
  site: "https://ankit-kotnala.github.io",
  base: process.env.DISHASTACK_BASE || "/",
});
