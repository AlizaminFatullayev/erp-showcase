/**
 * Turns the machines described in src/features/machines/models into glTF files.
 * Runs in Node, bundled by export-models.mjs. Each moving part keeps its own named node,
 * so the page can drive the axes and point at the parts.
 */
import { Accessor, Document, NodeIO, type Node, type Mesh } from "@gltf-transform/core";
import { Euler, Quaternion } from "three";
import { Builder, type Built } from "@/features/factory/core/builder";
import { palette, type Finish } from "@/features/factory/core/palette";
import plant from "@/data/demo-plant.json";
import { models } from "@/features/machines/models";
import { bake } from "@/features/machines/scene/bake";
import type { MachineNode } from "@/features/machines/types";

/** Used by viewers other than this site, which replaces the materials with its own. */
const surface: Record<Finish, { metal: number; rough: number; alpha?: number; glow?: boolean }> = {
  paint: { metal: 0, rough: 0.85 },
  gloss: { metal: 0, rough: 0.42 },
  metal: { metal: 1, rough: 0.42 },
  chrome: { metal: 1, rough: 0.16 },
  glass: { metal: 0, rough: 0.08, alpha: 0.28 },
  emit: { metal: 0, rough: 1, glow: true },
};
const finishes = [...new Set(Object.values(palette).map(([f]) => f))];

class Exporter {
  readonly doc = new Document();
  private buffer = this.doc.createBuffer();
  private materials = new Map(
    finishes.map((f) => {
      const s = surface[f];
      const m = this.doc.createMaterial(f).setMetallicFactor(s.metal).setRoughnessFactor(s.rough);
      if (s.alpha) m.setAlphaMode("BLEND").setBaseColorFactor([1, 1, 1, s.alpha]);
      if (s.glow) m.setEmissiveFactor([0.5, 0.6, 0.65]);
      return [f, m] as const;
    }),
  );

  mesh(name: string, built: Built): Mesh {
    const mesh = this.doc.createMesh(name);
    for (const { finish, geometry } of built.meshes) {
      const prim = this.doc.createPrimitive().setMaterial(this.materials.get(finish)!);
      const attr = (type: "POSITION" | "NORMAL" | "COLOR_0", from: string) => {
        const a = geometry.getAttribute(from);
        const array = a.array as Float32Array;
        const acc = this.doc.createAccessor().setType(Accessor.Type.VEC3).setBuffer(this.buffer);
        // eight bits are too few for dark paint in linear light
        if (type === "COLOR_0") acc.setNormalized(true).setArray(Uint16Array.from(array, (v) => Math.round(Math.min(1, v) * 65535)));
        else acc.setArray(new Float32Array(array));
        prim.setAttribute(type, acc);
      };
      attr("POSITION", "position");
      attr("NORMAL", "normal");
      attr("COLOR_0", "color");
      mesh.addPrimitive(prim);
      geometry.dispose();
    }
    return mesh;
  }

  /** Pieces of one subsystem that never move against each other become a single mesh. */
  pieces(parent: Node, nodes: MachineNode[]) {
    const still = new Map<string, MachineNode[]>();
    for (const n of nodes) {
      const pose = n.move?.(0) ?? {};
      if (pose.s !== undefined && pose.s < 0.01) continue;
      if (!n.part && !n.children) {
        const key = `${n.sys}|${!!n.shell}`;
        still.set(key, [...(still.get(key) ?? []), n]);
        continue;
      }
      const node = this.doc.createNode(n.part ?? n.sys).setTranslation([...(n.at ?? [0, 0, 0])]);
      node.setRotation(new Quaternion().setFromEuler(new Euler(...(n.rot ?? [0, 0, 0]))).toArray() as [number, number, number, number]);
      parent.addChild(node);
      let inner = node;
      if (n.part || n.move) {
        inner = this.doc.createNode(`${n.part ?? n.sys}-moving`);
        node.addChild(inner);
        if (n.part) inner.setExtras({ part: n.part });
        else inner.setTranslation([pose.x ?? 0, pose.y ?? 0, pose.z ?? 0]).setRotation(new Quaternion().setFromEuler(new Euler(pose.rx ?? 0, pose.ry ?? 0, pose.rz ?? 0)).toArray() as [number, number, number, number]);
      }
      this.pieces(inner, [{ sys: n.sys, build: n.build, shell: n.shell }, ...(n.children ?? [])]);
    }
    for (const [key, list] of still) {
      const [sys, shell] = key.split("|");
      const b = new Builder(true);
      bake(b, list, 0, true);
      const built = b.build();
      if (built.meshes.length) parent.addChild(this.doc.createNode(`${sys}${shell === "true" ? "-cover" : ""}`).setMesh(this.mesh(sys, built)).setExtras({ sys, shell: shell === "true" }));
    }
  }
}

export async function run(outDir: string) {
  const io = new NodeIO();
  for (const model of Object.values(models)) {
    // only what the demo plant uses is published
    if (!plant.machines.some((m) => m.modelUrl.endsWith(`/${model.slug}.glb`))) continue;
    const full = new Exporter();
    const root = full.doc.createNode(model.slug);
    full.doc.createScene(model.slug).addChild(root);
    full.pieces(root, model.nodes);
    await io.write(`${outDir}/${model.slug}.glb`, full.doc);

    // The same machine from outside, in one piece, for the plant floor.
    const far = new Exporter();
    const b = new Builder(false);
    bake(b, model.nodes, 0, false);
    far.doc.createScene(model.slug).addChild(far.doc.createNode(model.slug).setMesh(far.mesh(model.slug, b.build())));
    await io.write(`${outDir}/${model.slug}.plant.glb`, far.doc);
  }
}
