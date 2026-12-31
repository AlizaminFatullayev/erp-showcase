/**
 * Writes the concept machines as plain glTF into assets/models, then compresses them:
 *   npm run models
 * A customer's own machine skips this step: put its .glb in assets/models and run
 *   npm run assets
 */
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const out = path.resolve("assets/models");
const bundle = path.resolve("node_modules/.cache/export-models.mjs");
await mkdir(out, { recursive: true });
await build({ entryPoints: ["scripts/export-models.entry.ts"], outfile: bundle, bundle: true, platform: "node", format: "esm", packages: "external", tsconfig: "tsconfig.json", alias: { "@": path.resolve("src") }, logLevel: "warning" });
const { run } = await import(pathToFileURL(bundle).href);
await run(out);
await rm(bundle);
await import("./optimize-assets.mjs");
