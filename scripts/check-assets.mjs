/** Fails when a model or the site outgrows its budget:  npm run check:assets */
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { inspect } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
import { budgets, largestFile, largestSite, largestTexture } from "./budget.mjs";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const problems = [];

const models = [
  ...(await readdir("public/models")).map((f) => [f, `public/models/${f}`]),
  ...(await readdir("public/cad", { recursive: true })).map((f) => [`cad/${f}`, `public/cad/${f}`]),
].filter(([f]) => f.endsWith(".glb"));
for (const [file, at] of models) {
  const { size } = await stat(at);
  const report = inspect(await io.read(at));
  const triangles = report.meshes.properties.reduce((n, m) => n + m.glPrimitives, 0);
  const texture = Math.max(0, ...report.textures.properties.flatMap((t) => t.resolution.split("x").map(Number)));
  const limit = budgets.find((b) => b.match.test(file));
  console.log(`${file.padEnd(34)} ${(size / 1024).toFixed(0).padStart(5)} KB ${String(triangles).padStart(7)} triangles`);
  if (size > limit.bytes) problems.push(`${file}: ${size} bytes, limit ${limit.bytes}`);
  if (triangles > limit.triangles) problems.push(`${file}: ${triangles} triangles, limit ${limit.triangles}`);
  if (texture > largestTexture) problems.push(`${file}: texture of ${texture} px, limit ${largestTexture}`);
}

/** Total of everything that will be published. */
const root = process.argv[2] ?? "public";
let total = 0;
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const name = path.join(entry.parentPath, entry.name);
  const { size } = await stat(name);
  total += size;
  if (size > largestFile) problems.push(`${name}: larger than GitHub accepts`);
}
console.log(`${root}: ${(total / 1024 / 1024).toFixed(1)} MB in total`);
if (total > largestSite) problems.push(`${root}: larger than GitHub Pages allows`);

if (problems.length) {
  console.error(`\nOver budget:\n${problems.join("\n")}`);
  process.exit(1);
}
