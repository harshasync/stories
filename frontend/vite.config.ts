import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const ARTICLE_META_ROUTES = [
  {
    routePath: "cricket/srh-ipl-2026-2027",
    title:
      "SRH 2027 Auction Blueprint: Fix the Powerplay or Stay Dangerous, Not Complete",
    description:
      "Complete 13-bowler IPL 2026 scorecard, phase graphics, fielding audit, trades, and SRH’s ₹40.15 Cr IPL 2027 auction blueprint.",
    image: "https://articles.harsharoyal.in/images/srh-header.jpg",
    url: "https://articles.harsharoyal.in/cricket/srh-ipl-2026-2027",
  },
  {
    routePath: "cricket/who-next-australia-cricket",
    title:
      "WHO NEXT? For forty years, Australia has found a way to replace its heroes.",
    description:
      "From Border and Waugh to Cummins — how Australian cricket keeps rebuilding, and whether the next generation is ready.",
    image: "https://articles.harsharoyal.in/images/srh-header.jpg",
    url: "https://articles.harsharoyal.in/cricket/who-next-australia-cricket",
  },
];

function articleSocialMetaPlugin(): Plugin {
  return {
    name: "article-social-meta-pages",
    closeBundle() {
      const distDir = path.resolve(process.cwd(), "dist");
      const baseHtmlPath = path.join(distDir, "index.html");
      if (!fs.existsSync(baseHtmlPath)) return;
      const baseHtml = fs.readFileSync(baseHtmlPath, "utf-8");

      for (const route of ARTICLE_META_ROUTES) {
        const outDir = path.join(distDir, ...route.routePath.split("/"));
        fs.mkdirSync(outDir, { recursive: true });
        const customHtml = baseHtml
          .replace(/<title>.*?<\/title>/, `<title>${route.title}</title>`)
          .replace(
            /<meta name="description" content=".*?" \/>/,
            `<meta name="description" content="${route.description}" />`
          )
          .replace(
            /<meta property="og:title" content=".*?" \/>/,
            `<meta property="og:title" content="${route.title}" />`
          )
          .replace(
            /<meta property="og:description" content=".*?" \/>/,
            `<meta property="og:description" content="${route.description}" />`
          )
          .replace(
            /<meta property="og:url" content=".*?" \/>/,
            `<meta property="og:url" content="${route.url}" />`
          )
          .replace(
            /<meta property="og:image" content=".*?" \/>/,
            `<meta property="og:image" content="${route.image}" />`
          )
          .replace(
            /<meta property="og:image:secure_url" content=".*?" \/>/,
            `<meta property="og:image:secure_url" content="${route.image}" />`
          )
          .replace(
            /<meta name="twitter:title" content=".*?" \/>/,
            `<meta name="twitter:title" content="${route.title}" />`
          )
          .replace(
            /<meta name="twitter:description" content=".*?" \/>/,
            `<meta name="twitter:description" content="${route.description}" />`
          )
          .replace(
            /<meta name="twitter:image" content=".*?" \/>/,
            `<meta name="twitter:image" content="${route.image}" />`
          );

        fs.writeFileSync(path.join(outDir, "index.html"), customHtml, "utf-8");
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), articleSocialMetaPlugin()],
});
