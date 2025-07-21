const fs = require("fs");

const { writeBuildTimestamp } = require("./utils");

const esbuild = require("esbuild");

const flags = process.argv.slice(2);

const esbuildConfig = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  outfile: "out/extension.js",
  external: [
    "vscode",
    "esbuild",
    "./xhr-sync-worker.js",
    // Core module dependencies that should be external
    "@aws-sdk/client-bedrock-runtime",
    "@aws-sdk/client-sagemaker-runtime",
    "@aws-sdk/credential-providers",
    "@continuedev/fetch",
    "@continuedev/llm-info",
    "@continuedev/openai-adapters",
    "@mozilla/readability",
    "@octokit/rest",
    "async-mutex",
    "cheerio",
    "fastest-levenshtein",
    "handlebars",
    "js-tiktoken",
    "jsdom",
    "jinja-js",
    "puppeteer-chromium-resolver",
    "replicate",
    "request",
    "socket.io-client",
    "sqlite",
    "sqlite3",
    "uuid",
    "workerpool",
    "quick-lru",
    "shiki",
    "comment-json",
    "tar",
    "dotenv",
    "dbinfoz",
    "is-localhost-ip",
    "adf-to-md",
    "pg",
    "node-html-markdown",
    "wink-nlp-utils",
    "plist",
    "google-auth-library",
    "system-ca",
    "web-tree-sitter",
    "onnxruntime-node",
    "onnxruntime-web",
    "onnxruntime-common",
    "@continuedev/config-yaml",
    "@modelcontextprotocol/sdk",
    "@huggingface/jinja",
    // Additional dependencies that might be imported
    "axios",
    "diff",
    "follow-redirects",
    "ignore",
    "lru-cache",
    "node-fetch",
    "posthog-node",
    "puppeteer",
    "vectordb",
    "winston",
    "yaml",
    "zod",
  ],
  format: "cjs",
  platform: "node",
  sourcemap: flags.includes("--sourcemap"),
  loader: {
    // eslint-disable-next-line @typescript-eslint/naming-convention
    ".node": "file",
  },

  // To allow import.meta.path for transformers.js
  // https://github.com/evanw/esbuild/issues/1492#issuecomment-893144483
  inject: ["./scripts/importMetaUrl.js"],
  define: { "import.meta.url": "importMetaUrl" },
  supported: { "dynamic-import": false },
  metafile: true,
  plugins: [
    {
      name: "on-end-plugin",
      setup(build) {
        build.onEnd((result) => {
          if (result.errors.length > 0) {
            console.error("Build failed with errors:", result.errors);
            throw new Error(result.errors);
          } else {
            try {
              fs.writeFileSync(
                "./build/meta.json",
                JSON.stringify(result.metafile, null, 2),
              );
            } catch (e) {
              console.error("Failed to write esbuild meta file", e);
            }
            console.log("VS Code Extension esbuild complete"); // used verbatim in vscode tasks to detect completion
          }
        });
      },
    },
  ],
};

void (async () => {
  // Create .buildTimestamp.js before starting the first build
  writeBuildTimestamp();
  // Bundles the extension into one file
  if (flags.includes("--watch")) {
    const ctx = await esbuild.context(esbuildConfig);
    await ctx.watch();
  } else if (flags.includes("--notify")) {
    const inFile = esbuildConfig.entryPoints[0];
    const outFile = esbuildConfig.outfile;

    // The watcher automatically notices changes to source files
    // so the only thing it needs to be notified about is if the
    // output file gets removed.
    if (fs.existsSync(outFile)) {
      console.log("VS Code Extension esbuild up to date");
      return;
    }

    fs.watchFile(outFile, (current, previous) => {
      if (current.size > 0) {
        console.log("VS Code Extension esbuild rebuild complete");
        fs.unwatchFile(outFile);
        process.exit(0);
      }
    });

    console.log("Triggering VS Code Extension esbuild rebuild...");
    writeBuildTimestamp();
  } else {
    await esbuild.build(esbuildConfig);
  }
})();
