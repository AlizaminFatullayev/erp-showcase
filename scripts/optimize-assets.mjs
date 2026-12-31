/**
 * assets/models/*.glb in, public/models/*.glb out: duplicate data merged, unused data dropped,
 * numbers stored in fewer bits and packed with meshopt. Node names and extras are kept,
 * because the site finds moving parts by them.
 *   npm run assets            every file
 *   npm run assets lathe.glb  one file
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
const only = process.argv.slice(2).filter((a) => a.endsWith(".glb"));
const files = only.length ? only : (await readdir("assets/models")).filter((f) => f.endsWith(".glb"));
await mkdir("public/models", { recursive: true });

for (const file of files) {
  const doc = await io.read(`assets/models/${file}`);
  const steps = [dedup(), prune({ keepExtras: true, keepLeaves: true }), weld()];
  // The concept machines have no textures. CAD exports often do: they are capped at 1024 px.
  if (doc.getRoot().listTextures().length) steps.push(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024] }));
  steps.push(meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 8, quantizeColor: 16 }));
  await doc.transform(...steps);
  await io.write(`public/models/${file}`, doc);
  const [a, b] = await Promise.all([stat(`assets/models/${file}`), stat(`public/models/${file}`)]);
  console.log(`${file.padEnd(34)} ${(a.size / 1024).toFixed(0).padStart(6)} KB  to ${(b.size / 1024).toFixed(0).padStart(5)} KB`);
}
