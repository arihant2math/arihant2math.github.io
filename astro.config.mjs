import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { githubAlerts } from "./src/lib/github-alerts.ts";

export default defineConfig({
  site: "https://arihant2math.github.io",
  integrations: [sitemap()],
  markdown: {
    processor: satteri({
      mdastPlugins: [githubAlerts],
      features: { attributes: true },
    }),
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
    },
  },
});
