/** Compresses the modelled library: node scripts/facility/library.mjs in.glb [out.glb]    See art/README.md. */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize, reorder, weld, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { statSync } from "node:fs";

const [input, output = "public/models/facility/plant.glb"] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(input);
await doc.transform(weld(), dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }), meshopt({ encoder: MeshoptEncoder, level: "high" }));
await io.write(output, doc);
console.log(`${doc.getRoot().listNodes().length} nodes, ${(statSync(output).size / 1e6).toFixed(2)} MB`);
