import { build } from "esbuild";

// Bundle the Lambda into a single ESM file. Run from the repo root:
//   pnpm build:lambda
await build({
  entryPoints: ["aws/src/handler.ts"],
  outfile: "aws/dist/index.mjs",
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  sourcemap: true,
  legalComments: "none",
  logLevel: "info",
  banner: {
    // Some bundled CJS dependencies call require(); provide it under ESM.
    js: "import { createRequire as __createRequire } from 'node:module';const require=__createRequire(import.meta.url);",
  },
});
