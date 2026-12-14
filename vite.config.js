import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { findSection } from "./src/data/sections.js";
import { respond } from "./server/http.js";
import { sitemap } from "./server/sitemap.js";

// Both renderers must know which logos exist before React emits an image or preload.
function companyLogoUrls() {
  return readdirSync("public/Images/Company_Logos", { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".png"))
    .map(entry => `/Images/Company_Logos/${entry.name}`)
    .sort();
}

// Resolve hashed browser assets at build time. No filesystem access in the function.
function builtAssets() {
  const manifest = JSON.parse(readFileSync("dist/.vite/manifest.json", "utf8"));
  const css = "/" + manifest["style.css"].file;
  return {
    __JOB_ASSETS__: JSON.stringify({ js: "/" + manifest["src/entry-job.jsx"].file, css }),
    __SECTION_ASSETS__: JSON.stringify({ js: "/" + manifest["index.html"].file, css }),
  };
}

function siteRoutes(env) {
  function install(server, dev) {
    server.middlewares.use((req, res, next) => {
      const path = req.url.split("?")[0];
      if (path === "/sitemap.xml") return respond(req, res, () => sitemap(env));
      if (path === "/jobs" || path === "/jobs/") {
        return respond(req, res, () => ({ status: 307, location: "/" + req.url.slice(path.length), body: "" }));
      }
      const job = path.startsWith("/jobs/");
      if (!job && !findSection(path.replace(/\/$/, ""))) return next();
      return respond(req, res, async () => {
        const renderer = dev
          ? await server.ssrLoadModule("/server/render.jsx")
          : await import(pathToFileURL(resolve("dist-server/render.js")).href);
        const render = job ? renderer.renderJob : renderer.renderSection;
        if (!dev) return render(path, env);
        const js = job ? "/src/entry-job.jsx" : "/src/main.jsx";
        const result = await render(path, env, { js, css: "/src/styles.css" });
        if (result.body.includes('type="module"')) {
          // Inject Vite's refresh runtime without transforming user-provided text.
          const shell = await server.transformIndexHtml(path, "<html><head></head></html>");
          result.body = result.body.replace("</head>", () => shell.split("<head>")[1].split("</head>")[0] + "</head>");
        }
        return result;
      });
    });
  }

  return {
    name: "site-pages",
    configureServer(server) { install(server, true); },
    configurePreviewServer(server) { install(server, false); },
  };
}

export default defineConfig(({ mode, isSsrBuild }) => ({
  plugins: [react(), siteRoutes(loadEnv(mode, process.cwd(), ["VITE_", "JOB_"]))],
  server: { watch: { usePolling: true, interval: 500 } },
  define: {
    __COMPANY_LOGO_URLS__: JSON.stringify(companyLogoUrls()),
    ...(isSsrBuild ? builtAssets() : {}),
  },
  ssr: { noExternal: ["lucide-react"] },
  build: isSsrBuild
    ? { outDir: "dist-server", copyPublicDir: false }
    : {
        manifest: true,
        cssCodeSplit: false,
        rollupOptions: { input: ["index.html", "src/entry-job.jsx"] },
      },
}));
