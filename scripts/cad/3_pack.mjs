/**
 * Step 3 of 3. Simplifies and compresses the meshes, and writes what the site loads:
 *
 *   node scripts/cad/3_pack.mjs work/ public/cad/<machine>
 *
 * parts.glb holds one mesh per distinct part; tree.json says where each piece sits,
 * what holds it and which way it leaves. Metres, y up, standing on the floor.
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

const [work, out] = process.argv.slice(2);
const tree = JSON.parse(await readFile(`${work}/tree.json`, "utf8"));
const { protos } = JSON.parse(await readFile(`${work}/parts.json`, "utf8"));
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);

/** Arrays from a NumPy .npz archive, read through its central directory. */
async function npz(file) {
  const buf = await readFile(file);
  const arrays = {};
  let end = buf.length - 22;
  while (buf.readUInt32LE(end) !== 0x06054b50) end--;
  let at = buf.readUInt32LE(end + 16);
  for (let n = buf.readUInt16LE(end + 10); n > 0; n--) {
    const [method, size, nameLength, extra, comment, head] = [buf.readUInt16LE(at + 10), buf.readUInt32LE(at + 20), buf.readUInt16LE(at + 28), buf.readUInt16LE(at + 30), buf.readUInt16LE(at + 32), buf.readUInt32LE(at + 42)];
    const name = buf.toString("utf8", at + 46, at + 46 + nameLength);
    const from = head + 30 + buf.readUInt16LE(head + 26) + buf.readUInt16LE(head + 28);
    const raw = buf.subarray(from, from + size);
    const data = method ? inflateRawSync(raw) : raw;
    const skip = 10 + data.readUInt16LE(8);
    const Type = data.toString("latin1", 10, skip).includes("<u4") ? Uint32Array : Float32Array;
    const body = data.subarray(skip);
    arrays[name.replace(".npy", "")] = new Type(body.buffer.slice(body.byteOffset, body.byteOffset + body.length));
    at += 46 + nameLength + extra + comment;
  }
  return arrays;
}
const { P, N, I, C } = await npz(`${work}/mesh.npz`);

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
const material = doc.createMaterial("cad").setRoughnessFactor(0.5).setMetallicFactor(0.3);
const used = new Set(tree.parts.flatMap((p) => p.solids.map((s) => String(s.proto))));
const S = 0.001;
let triangles = 0;
const shrunk = {};
for (const key of used) {
  const { v, i } = protos[key];
  const count = v[1] - v[0];
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), colour = new Uint8Array(count * 4);
  for (let k = 0; k < count; k++) {
    const q = (v[0] + k) * 3;
    position.set([P[q] * S, P[q + 1] * S, P[q + 2] * S], k * 3);
    normal.set([N[q], N[q + 1], N[q + 2]], k * 3);
    // No colour in the drawing: plain steel grey. Pure black hides all shape, so it is lifted a little.
    const c = C[q] < 0 ? [0.42, 0.43, 0.44] : [C[q], C[q + 1], C[q + 2]].map((x) => 0.022 + x * 0.9);
    colour.set([...c.map((x) => Math.round(Math.min(1, x) * 255)), 255], k * 4);
  }
  const index = new Uint32Array(i[1] - i[0]);
  for (let k = 0; k < index.length; k++) index[k] = I[i[0] + k];
  // Half a tenth of a millimetre for small parts, more for long ones; threads are the main saving.
  const size = protos[key].size;
  const error = (Math.max(0.09, Math.min(0.35, size * 0.006)) / size);
  const goal = Math.max(300, Math.min(index.length, 3 * (size < 60 ? 520 : 3200)));
  const [less] = MeshoptSimplifier.simplify(index, position, 3, Math.floor(goal / 3) * 3, error, ["Permissive"]);
  const best = less.length < index.length ? less : index;
  triangles += best.length / 3;
  // Keep only the points still in use.
  const map = new Map();
  const small = best.map((x) => (map.has(x) || map.set(x, map.size), map.get(x)));
  const take = (from, n, Type) => { const a = new Type(map.size * n); for (const [o, t] of map) for (let k = 0; k < n; k++) a[t * n + k] = from[o * n + k]; return a; };
  shrunk[key] = best.length / 3;
  const acc = (array, type, normalized = false) => doc.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(material)
    .setIndices(acc(map.size < 65536 ? new Uint16Array(small) : small, "SCALAR"))
    .setAttribute("POSITION", acc(take(position, 3, Float32Array), "VEC3"))
    .setAttribute("NORMAL", acc(take(normal, 3, Float32Array), "VEC3"))
    .setAttribute("COLOR_0", acc(take(colour, 4, Uint8Array), "VEC4", true));
  scene.addChild(doc.createNode(`s${key}`).setMesh(doc.createMesh(`s${key}`).addPrimitive(prim)));
}
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 8 }), prune());

/* z up in millimetres becomes y up in metres */
const [cx, cy] = tree.centre;
const turn = ([x, y, z]) => [x, z, -y];
const r = (x, n = 5) => +x.toFixed(n);
const parts = tree.parts.map((p) => ({
  id: p.id, name: p.name, kind: p.kind, group: p.group, ...(p.ref ? { ref: p.ref } : {}), needs: p.needs,
  axis: turn(p.axis).map((x) => r(x, 3)), spread: turn(p.spread).map((x) => r(x * S, 4)),
  solids: p.solids.map(({ proto, m }) => {
    // rows of the new matrix: x = X, y = Z, z = -Y
    const row = (a, k) => [m[a * 4] * k, m[a * 4 + 1] * k, m[a * 4 + 2] * k];
    const at = [(m[3] - cx) * S, (m[11] - tree.floor) * S, -(m[7] - cy) * S];
    return { s: `s${proto}`, m: [...row(0, 1), at[0], ...row(2, 1), at[1], ...row(1, -1), at[2]].map((x) => r(x)) };
  }),
}));
await mkdir(out, { recursive: true });
const { machine, groups, size } = tree;
await writeFile(`${out}/tree.json`, JSON.stringify({ machine, size: [size[0] * S, size[2] * S, size[1] * S].map((x) => r(x, 3)), groups: groups.map(({ id, name, does }) => ({ id, name, does })), parts }));
await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder }).write(`${out}/parts.glb`, doc);
const drawn = tree.parts.flatMap((p) => p.solids).reduce((n, s) => n + shrunk[s.proto], 0);
console.log(`${parts.length} pieces from ${used.size} shapes, ${triangles} triangles stored, ${drawn} drawn, ${((await stat(`${out}/parts.glb`)).size / 1024).toFixed(0)} KB`);
