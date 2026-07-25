import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json";
import { sites } from "./build/sites-vite-plugin";
// @ts-expect-error -- plain ESM build helper, no type declarations
import { renderArticles } from "./build/render-articles.mjs";
// @ts-expect-error -- plain ESM build helper, no type declarations
import { validate } from "./build/validate-content.mjs";

const isCodexSeatbeltSandbox = process.env.CODEX_SANDBOX === "seatbelt";

export default defineConfig(async () => {
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  const { cloudflare } = await import("@cloudflare/vite-plugin");

  // Article pages are generated from content/*.json before Vite resolves its inputs,
  // so every story is a real, statically served HTML page.
  const { articles, inputs } = (await renderArticles()) as {
    articles: { slug: string; title: string }[];
    inputs: Record<string, string>;
  };

  const { errors, warnings } = validate(articles) as { errors: string[]; warnings: string[] };
  for (const warning of warnings) console.warn(`[content] ${warning}`);
  if (errors.length) {
    throw new Error(`Content failed validation:\n  - ${errors.join("\n  - ")}`);
  }

  console.log(`[uk-motors-post] generated ${articles.length} article pages`);

  return {
    // Scoped to the client environment only — the worker environment must keep
    // worker/index.ts as its sole entry.
    environments: {
      client: {
        build: {
          rollupOptions: {
            input: {
              main: fileURLToPath(new URL("./index.html", import.meta.url)),
              ...inputs,
            },
          },
        },
      },
    },
    server: isCodexSeatbeltSandbox
      ? { watch: { useFsEvents: false, usePolling: true } }
      : undefined,
    plugins: [
      sites(),
      cloudflare({
        config: {
          name: "server",
          main: "./worker/index.ts",
          compatibility_flags: ["nodejs_compat"],
          assets: {
            binding: "ASSETS",
          },
          vars: {
            SITE_PROJECT_ID: hostingConfig.project_id,
          },
        },
      }),
    ],
  };
});
