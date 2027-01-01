"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Built } from "@/features/factory/core/builder";
import { models } from "@/features/machines/models";
import type { MachineNode, MachineSlug } from "@/features/machines/types";
import { assets, seedOf } from "../assets";
import { siteProp } from "../assets/props";
import { siteBuilder, plain, type SiteFinish } from "../engine/finishes";
import { Path } from "../engine/path";
import { clock, useFacility } from "../store";
import type { Facility, SceneObject } from "../types";
import { matrixOf, shape } from "./batches";
import type { World } from "./world";

const ONE = new THREE.Vector3(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);

/** Instances that are placed again on every frame. */
class Crowd {
  readonly group = new THREE.Group();
  private meshes: THREE.InstancedMesh[];
  constructor(built: Built<SiteFinish>, world: World, readonly count: number, shadow = false) {
    this.meshes = built.meshes.map(({ geometry, finish }) => {
      const m = new THREE.InstancedMesh(geometry, world.common.materials[finish], count);
      m.frustumCulled = false;
      m.castShadow = shadow;
      m.receiveShadow = true;
      m.raycast = () => {};
      return m;
    });
    if (this.meshes.length) this.group.add(...this.meshes);
  }
  set(i: number, m: THREE.Matrix4) {
    for (const x of this.meshes) x.setMatrixAt(i, m);
  }
  commit(n = this.count) {
    for (const x of this.meshes) {
      x.count = n;
      x.instanceMatrix.needsUpdate = true;
    }
  }
  dispose(shapes = false) {
    this.meshes.forEach((m) => (shapes && m.geometry.dispose(), m.dispose()));
  }
}

/** Soft patch under moving things, in place of a moving shadow. */
function contact(count: number, w: number, d: number) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 vUv; void main(){ vec2 q = abs(vUv - .5) * 2.; float a = (1. - smoothstep(.45, 1., q.x)) * (1. - smoothstep(.4, 1., q.y)); gl_FragColor = vec4(0., 0., 0., a * .55); }`,
  });
  const mesh = new THREE.InstancedMesh(g, m, count);
  mesh.frustumCulled = false;
  mesh.raycast = () => {};
  mesh.renderOrder = 1;
  return mesh;
}

interface Joint {
  node: MachineNode;
  parent: number;
  rest: THREE.Matrix4;
  crowd?: Crowd;
  now: THREE.Matrix4;
}

/** Every robot on the site, drawn together and each at its own point in the cycle. */
function robots(world: World, list: SceneObject[]) {
  const model = models["handling-robot" as MachineSlug];
  const joints: Joint[] = [];
  const walk = (nodes: MachineNode[], parent: number) => {
    for (const node of nodes) {
      const rest = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(node.rot ?? [0, 0, 0]))).setPosition(...(node.at ?? [0, 0, 0]));
      const i = joints.push({ node, parent, rest, now: new THREE.Matrix4() }) - 1;
      if (node.build && !node.inner) {
        const b = siteBuilder(false);
        node.build(plain(b));
        joints[i].crowd = new Crowd(b.build(), world, list.length, true);
      }
      if (node.children) walk(node.children, i);
    }
  };
  walk(model.nodes, -1);
  const group = new THREE.Group();
  joints.forEach((j) => j.crowd && group.add(j.crowd.group));
  const bases = list.map((o) => matrixOf(o));
  const phase = list.map((o) => seedOf(o.id)() * model.cycle);
  const pose = new THREE.Matrix4();
  const out = new THREE.Matrix4();
  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  return {
    group,
    step(t: number, skip: string | null) {
      let n = 0;
      list.forEach((o, i) => {
        if (o.id === skip || o.hidden) return;
        for (const j of joints) {
          j.now.copy(j.parent < 0 ? bases[i] : joints[j.parent].now).multiply(j.rest);
          if (j.node.move) {
            const p = j.node.move((t + phase[i]) % model.cycle);
            pose.compose(pos.set(p.x ?? 0, p.y ?? 0, p.z ?? 0), quat.setFromEuler(euler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)), ONE);
            j.now.multiply(pose);
          }
          j.crowd?.set(n, out.copy(j.now));
        }
        n++;
      });
      joints.forEach((j) => j.crowd?.commit(n));
    },
    dispose() {
      joints.forEach((j) => j.crowd?.dispose(true));
    },
  };
}

/** Goods on running belts. */
function belts(world: World, list: SceneObject[]) {
  const kinds = new Map<string, { o: SceneObject; x0: number; n: number; gap: number; len: number }[]>();
  for (const o of list) {
    const p = o.params ?? {};
    const len = Number(p.length ?? 8);
    const gap = Number(p.gap ?? 1.8);
    const key = String(p.goods);
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key)!.push({ o, x0: -len / 2, n: Math.floor(len / gap), gap, len });
  }
  const group = new THREE.Group();
  const runs = [...kinds].map(([prop, rows]) => {
    const crowd = new Crowd(siteProp(prop), world, rows.reduce((s, r) => s + r.n, 0), false);
    group.add(crowd.group);
    return { crowd, rows: rows.map((r) => ({ ...r, m: matrixOf(r.o) })) };
  });
  const m = new THREE.Matrix4();
  const s = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  return {
    group,
    step(t: number) {
      for (const { crowd, rows } of runs) {
        let i = 0;
        for (const r of rows)
          for (let k = 0; k < r.n; k++) {
            const span = r.n * r.gap;
            const d = (k * r.gap + t * 0.2) % span;
            const grow = Math.min(1, d / 0.3, (span - d) / 0.3);
            m.compose(p.set(r.x0 + (r.len - span) / 2 + d, 0.87, 0), q, s.setScalar(Math.max(0.001, grow))).premultiply(r.m);
            crowd.set(i++, m);
          }
        crowd.commit();
      }
    },
    dispose: () => runs.forEach((r) => r.crowd.dispose()),
  };
}

/** Vehicles on their loops. */
function traffic(world: World, facility: Facility) {
  const group = new THREE.Group();
  const shade = contact(facility.traffic.length, 3.6, 2.2);
  group.add(shade);
  const runs = facility.traffic.map((v) => {
    const body = new Crowd(shape(v), world, 1);
    group.add(body.group);
    const b = siteBuilder(false);
    assets[v.asset].goods?.(b, v.params ?? {}, seedOf(v.id));
    const loads = b.build().instances.flatMap(({ prop, matrices }) => matrices.map((at) => ({ crowd: new Crowd(siteProp(prop), world, 1), at })));
    loads.forEach((l) => group.add(l.crowd.group));
    return { v, path: new Path(v.path, true), body, loads };
  });
  const m = new THREE.Matrix4();
  const n = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  return {
    group,
    step(t: number) {
      runs.forEach((r, i) => {
        const { p: at, ry } = r.path.sample(r.v.phase * r.path.length + t * r.v.speed);
        m.compose(p.set(...at), q.setFromAxisAngle(Y, ry), ONE);
        r.body.set(0, m);
        r.body.commit();
        for (const l of r.loads) {
          l.crowd.set(0, n.copy(m).multiply(l.at));
          l.crowd.commit();
        }
        shade.setMatrixAt(i, n.copy(m).setPosition(at[0], at[1] + 0.02, at[2]));
      });
      shade.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      runs.forEach((r) => (r.body.dispose(), r.loads.forEach((l) => l.crowd.dispose())));
      shade.geometry.dispose();
      (shade.material as THREE.Material).dispose();
      shade.dispose();
    },
  };
}

/** Everything that keeps moving while nobody touches the scene. */
export function Living({ world, facility }: { world: World; facility: Facility }) {
  const scene = useThree((s) => s.scene);
  const live = useRef<{ group: THREE.Group; parts: { step(t: number, skip: string | null): void; dispose(): void }[] } | null>(null);
  useEffect(() => {
    const list = facility.objects.filter((o) => o.asset === "handling-robot");
    const moving = facility.objects.filter((o) => o.asset === "conveyor" && o.params?.goods && !o.hidden);
    const parts = [robots(world, list), belts(world, moving), traffic(world, facility)];
    const group = new THREE.Group();
    group.add(...parts.map((p) => p.group));
    scene.add(group);
    live.current = { group, parts };
    return () => {
      scene.remove(group);
      parts.forEach((p) => p.dispose());
      live.current = null;
    };
  }, [world, facility, scene]);

  useFrame((_, dt) => {
    if (!live.current) return;
    const { group, parts } = live.current;
    const s = useFacility.getState();
    const empty = s.section.exploded || s.section.building !== null;
    group.visible = !world.sealed && !empty && !(s.inspect?.isolated ?? false);
    if (!s.reduced) clock.ambient += Math.min(dt, 0.1);
    if (group.visible) parts.forEach((p) => p.step(clock.ambient, s.inspect?.id ?? null));
  }, -1);
  return null;
}
