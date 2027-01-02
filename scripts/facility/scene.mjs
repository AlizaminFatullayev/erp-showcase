/** npm run facility:scene -- <out>    See art/README.md. */
import path from "node:path";
import { rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const bundle = path.resolve("node_modules/.cache/facility-scene.mjs");
await build({ entryPoints: ["scripts/facility/scene.entry.ts"], outfile: bundle, bundle: true, platform: "node", format: "esm", packages: "external", tsconfig: "tsconfig.json", alias: { "@": path.resolve("src") }, jsx: "automatic", logLevel: "warning" });
const { run } = await import(pathToFileURL(bundle).href);
await run(path.resolve(process.argv[2] ?? "node_modules/.cache/facility"));
await rm(bundle);
