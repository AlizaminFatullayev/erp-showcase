"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Built } from "@/features/factory/core/builder";
import type { Finish } from "@/features/factory/core/palette";
import { castsShadow } from "@/features/factory/objects/geo";
import { disposeProps, getProp } from "@/features/factory/objects/props";
import type { Quality } from "@/features/factory/types";
import { usePlantStore } from "@/store/plant-store";
import { createSurfaces, disposeSurfaces, type Surfaces } from "@/three/materials/surfaces";
import type { Facility } from "../data/schema";
import { FOOTPRINT, RACK, type MachineRow, type RackRow } from "../lib/rows";
import { rackOf } from "../lib/selection";
import { DebugReadout, debugging } from "./debug";
import { useModels } from "./gltf";
import { Orbit, viewFrom, type View } from "./orbit";
import { buildPlant, placeholder } from "./plant-build";
import { Studio } from "./studio";

interface Props {
  facility: Facility;
  machines: MachineRow[];
  racks: RackRow[];
  quality: Quality;
  reducedMotion: boolean;
  /** 0 to 1 while loading. */
  onProgress: (p: number) => void;
  onLost: () => void;
}

const FOV = 30;
const HEIGHT = { vmc: 2.9, hmc: 2.9, lathe: 2.2, "5axis": 2.9, press: 4, robot: 2.8 };
const ignore = () => null;

function Meshes({ built, surfaces, shadows }: { built: Built; surfaces: Surfaces; shadows: boolean }) {
  return built.meshes.map((m) => <mesh key={m.finish} geometry={m.geometry} material={surfaces[m.finish]} castShadow={shadows && castsShadow(m.finish)} receiveShadow raycast={ignore} />);
}

/** One draw call per object and finish, however many copies there are. */
function Copies({ prop, matrices, surfaces, detail }: { prop: string; matrices: THREE.Matrix4[]; surfaces: Surfaces; detail: boolean }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useLayoutEffect(() => {
    refs.current.forEach((mesh) => {
      matrices.forEach((m, i) => mesh?.setMatrixAt(i, m));
      mesh?.computeBoundingSphere();
    });
  }, [matrices]);
  return getProp(prop, detail).meshes.map((m, i) => (
    <instancedMesh key={m.finish} ref={(el) => { refs.current[i] = el; }} args={[m.geometry, undefined, matrices.length]} material={surfaces[m.finish]} castShadow={castsShadow(m.finish)} receiveShadow raycast={ignore} />
  ));
}

function useDisposable<T>(make: () => T, drop: (t: T) => void): T {
  const [value] = useState(make);
  useEffect(() => () => drop(value), [value, drop]);
  return value;
}
const dropBuilt = (b: Built) => b.meshes.forEach((m) => m.geometry.dispose());

function MachineOnFloor({ machine, model, surfaces }: { machine: MachineRow; model?: THREE.Group; surfaces: Surfaces }) {
  const [w, d] = FOOTPRINT[machine.type];
  const h = HEIGHT[machine.type];
  const block = useDisposable(() => placeholder(w * 0.9, h * 0.8, d * 0.8), dropBuilt);
  const body = useMemo(() => {
    if (!model) return null;
    const copy = model.clone();
    copy.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const finish = (o.material as THREE.Material).name as Finish;
      o.material = surfaces[finish];
      o.castShadow = castsShadow(finish);
      o.receiveShadow = true;
      o.raycast = ignore;
    });
    return copy;
  }, [model, surfaces]);
  const { select, hover } = usePlantStore.getState();
  return (
    <group position={machine.transform.position} rotation-y={machine.transform.rotationY}>
      {body ? <primitive object={body} /> : <Meshes built={block} surfaces={surfaces} shadows />}
      <mesh
        visible={false}
        position-y={h / 2}
        onClick={(e) => pick(e, () => select({ area: machine.areaId, machine: machine.id }))}
        onPointerOver={(e) => (e.stopPropagation(), hover(machine.id))}
        onPointerOut={() => hover(null)}
      >
        <boxGeometry args={[w, h, d]} />
      </mesh>
    </group>
  );
}

/** A drag that ends over an object is not a click on it. */
function pick(e: ThreeEvent<MouseEvent>, act: () => void) {
  if (e.delta > 6) return;
  e.stopPropagation();
  act();
}

function RackTarget({ rack }: { rack: RackRow }) {
  const { select, hover } = usePlantStore.getState();
  const w = rack.bays * RACK.bay;
  const h = rack.levels * RACK.level;
  return (
    <group position={rack.origin} rotation-y={rack.rotationY}>
      <mesh
        visible={false}
        position-y={h / 2}
        onPointerOver={(e) => (e.stopPropagation(), hover(rack.id))}
        onPointerOut={() => hover(null)}
        onClick={(e) =>
          pick(e, () => {
            const now = usePlantStore.getState().rack;
            const open = now === rack.id || !!now?.startsWith(`${rack.code}-`);
            // first the rack, then the location under the pointer
            const p = e.object.worldToLocal(e.point.clone());
            const bay = THREE.MathUtils.clamp(Math.floor((p.x + w / 2) / RACK.bay) + 1, 1, rack.bays);
            const level = THREE.MathUtils.clamp(Math.floor((p.y + h / 2) / RACK.level) + 1, 1, rack.levels);
            select({ area: rack.areaId, rack: open ? `${rack.code}-${String(bay).padStart(2, "0")}-${level}` : rack.id });
          })
        }
      >
        <boxGeometry args={[w, h, RACK.depth + 0.2]} />
      </mesh>
    </group>
  );
}

const edge = new THREE.Vector3();

/** Four bars around the selected place, and a painted floor under each area. */
function Marks({ facility, machines, racks }: Pick<Props, "facility" | "machines" | "racks">) {
  const area = usePlantStore((s) => s.area);
  const machine = usePlantStore((s) => s.machine);
  const rack = usePlantStore((s) => s.rack);
  const hovered = usePlantStore((s) => s.hovered);
  const { select, hover } = usePlantStore.getState();
  const floors = useDisposable(
    () => ({
      rest: new THREE.MeshStandardMaterial({ color: "#31373c", roughness: 0.9 }),
      near: new THREE.MeshStandardMaterial({ color: "#434f58", roughness: 0.9 }),
      on: new THREE.MeshStandardMaterial({ color: "#27495a", roughness: 0.9 }),
    }),
    (m) => Object.values(m).forEach((x) => x.dispose()),
  );
  const line = useDisposable(() => new THREE.MeshBasicMaterial({ color: "#93d6ee" }), (m) => m.dispose());
  const frame = useRef<THREE.InstancedMesh>(null);

  /** Centre, size and height of what is marked. */
  const marked = useMemo((): { at: [number, number, number]; size: [number, number, number] } | null => {
    const m = machines.find((x) => x.id === machine);
    if (m) {
      const [w, d] = FOOTPRINT[m.type];
      return { at: [m.transform.position[0], 0, m.transform.position[2]], size: [w + 0.5, 0, d + 0.5] };
    }
    const r = rackOf(racks, rack);
    if (r) {
      const l = r.locations.find((x) => x.code === rack);
      const w = r.bays * RACK.bay;
      if (l) return { at: [r.origin[0] - w / 2 + (l.bay - 0.5) * RACK.bay, (l.level - 1) * RACK.level, r.origin[2]], size: [RACK.bay - 0.08, RACK.level - 0.12, RACK.depth + 0.12] };
      return { at: [r.origin[0], 0, r.origin[2]], size: [w + 0.5, 0, RACK.depth + 0.6] };
    }
    const a = facility.areas.find((x) => x.id === area);
    if (!a) return null;
    const [x, z, w, d] = a.footprint;
    return { at: [x + w / 2, 0, z + d / 2], size: [w, 0, d] };
  }, [facility, machines, racks, area, machine, rack]);

  useLayoutEffect(() => {
    const f = frame.current!;
    f.visible = !!marked;
    if (!marked) return;
    const [w, h, d] = marked.size;
    const t = h ? 0.05 : w > 10 ? 0.14 : 0.08;
    const m = new THREE.Matrix4();
    let n = 0;
    const bar = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => f.setMatrixAt(n++, m.makeScale(sx, sy, sz).setPosition(edge.set(marked.at[0] + x, marked.at[1] + y, marked.at[2] + z)));
    for (const y of h ? [0.02, h] : [0.03]) for (const s of [-1, 1]) {
      bar(0, y, (s * d) / 2, w + t, t, t);
      bar((s * w) / 2, y, 0, t, t, d + t);
    }
    if (h) for (const a of [-1, 1]) for (const c of [-1, 1]) bar((a * w) / 2, h / 2, (c * d) / 2, t, h, t);
    f.count = n;
    f.instanceMatrix.needsUpdate = true;
  }, [marked]);

  return (
    <>
      {facility.areas.map((a) => {
        const [x, z, w, d] = a.footprint;
        return (
          <mesh
            key={a.id}
            position={[x + w / 2, 0.012, z + d / 2]}
            rotation-x={-Math.PI / 2}
            material={area === a.id ? floors.on : hovered === a.id ? floors.near : floors.rest}
            receiveShadow
            onClick={(e) => pick(e, () => select({ area: a.id }))}
            onPointerOver={(e) => (e.stopPropagation(), hover(a.id))}
            onPointerOut={() => hover(null)}
          >
            <planeGeometry args={[w, d]} />
          </mesh>
        );
      })}
      <instancedMesh ref={frame} args={[undefined, undefined, 12]} material={line} frustumCulled={false} raycast={ignore}>
        <boxGeometry />
      </instancedMesh>
    </>
  );
}

interface Label {
  id: string;
  text: string;
  at: [number, number, number];
}

/** Moves the name tags. They are plain HTML, so they stay sharp and readable. */
function Tags({ labels, tags }: { labels: Label[]; tags: Map<string, HTMLElement> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const l of labels) {
      const el = tags.get(l.id);
      if (!el) continue;
      v.set(...l.at).project(camera);
      el.style.visibility = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 ? "visible" : "hidden";
      el.style.transform = `translate3d(${((v.x * 0.5 + 0.5) * size.width).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * size.height).toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  });
  return null;
}

function Scene({ facility, machines, racks, quality, reducedMotion, onProgress, onLost }: Props) {
  const detail = quality === "high";
  const surfaces = useDisposable(() => createSurfaces(), disposeSurfaces);
  const built = useDisposable(() => buildPlant(facility, racks, detail), dropBuilt);
  const urls = useMemo(() => [...new Set(machines.map((m) => m.lodUrl!))], [machines]);
  const models = useModels(urls);
  const loaded = Object.keys(models).length;
  const { gl, scene, camera, invalidate, size } = useThree();
  const area = usePlantStore((s) => s.area);
  const machine = usePlantStore((s) => s.machine);
  const rack = usePlantStore((s) => s.rack);
  const command = usePlantStore((s) => s.command);

  // Shaders are prepared off the main path where the browser can, then the plan gives way.
  useEffect(() => {
    let gone = false;
    onProgress(0.4);
    gl.compileAsync(scene, camera).then(() => {
      if (gone) return;
      invalidate();
      onProgress(1);
    }, onLost);
    return () => {
      gone = true;
    };
  }, [gl, scene, camera, invalidate, onProgress, onLost]);
  useEffect(() => () => disposeProps(), []);
  useEffect(() => invalidate(), [area, machine, rack, loaded, invalidate]);

  const aspect = size.width / size.height;
  const view = useMemo((): View => {
    // Stops are composed for a landscape picture; a narrow one has to stand further back.
    const back = (v: View, most = 2.4): View => ({ ...v, distance: v.distance * Math.min(most, Math.max(1, 1.35 / aspect)) });
    const m = machines.find((x) => x.id === machine);
    if (m) {
      const [x, , z] = m.transform.position;
      return back({ target: [x, HEIGHT[m.type] * 0.42, z], distance: 11.5, azimuth: 0.5, polar: 1.12 }, 1.8);
    }
    const r = rackOf(racks, rack);
    if (r) {
      const l = r.locations.find((x) => x.code === rack);
      const w = r.bays * RACK.bay;
      if (l) return back({ target: [r.origin[0] - w / 2 + (l.bay - 0.5) * RACK.bay, (l.level - 0.4) * RACK.level, r.origin[2]], distance: 11, azimuth: 0.3, polar: 1.0 }, 1.5);
      return back({ target: [r.origin[0], 2.4, r.origin[2]], distance: 21, azimuth: 0.32, polar: 0.95 });
    }
    const a = facility.areas.find((x) => x.id === area);
    if (a) return back(viewFrom(a.cameraStop.position, a.cameraStop.target));
    return { target: [0, 0, 1.5], distance: 124 / Math.min(1.9, aspect) + 14, azimuth: 0.32, polar: 0.82 };
  }, [facility, machines, racks, area, machine, rack, aspect]);

  return (
    <>
      <fog attach="fog" args={["#0c1013", 70, 175]} />
      <Studio background="#0c1013" reach={40} mapSize={detail ? 4096 : 2048} stamp={loaded} />
      <Meshes built={built} surfaces={surfaces} shadows />
      {built.instances.map((i) => <Copies key={i.prop} {...i} surfaces={surfaces} detail={detail} />)}
      {machines.map((m) => <MachineOnFloor key={m.id} machine={m} model={models[m.lodUrl!]} surfaces={surfaces} />)}
      {racks.map((r) => <RackTarget key={r.id} rack={r} />)}
      <Marks facility={facility} machines={machines} racks={racks} />
      <Orbit view={view} command={command} reducedMotion={reducedMotion} near={6} far={190} maxPolar={1.35} />
    </>
  );
}

export default function PlantCanvas(props: Props) {
  const { facility, machines, racks, quality, onLost } = props;
  const area = usePlantStore((s) => s.area);
  const selected = usePlantStore((s) => s.machine ?? s.rack);
  const pointer = usePlantStore((s) => s.hovered !== null);
  const [debug] = useState(debugging);
  const [tags] = useState(() => new Map<string, HTMLElement>());

  const labels = useMemo((): Label[] => {
    if (selected) return [];
    if (!area) return facility.areas.map((a) => ({ id: a.id, text: a.label.en, at: [a.footprint[0] + a.footprint[2] / 2, a.kind === "storage" ? 7 : 4.6, a.footprint[1] + a.footprint[3] / 2] }));
    return [
      ...machines.filter((m) => m.areaId === area).map((m): Label => ({ id: m.id, text: m.displayName.split(" ")[0], at: [m.transform.position[0], HEIGHT[m.type] + 0.7, m.transform.position[2]] })),
      ...racks.filter((r) => r.areaId === area).map((r): Label => ({ id: r.id, text: r.code, at: [r.origin[0], r.levels * RACK.level + 0.5, r.origin[2]] })),
    ];
  }, [facility, machines, racks, area, selected]);

  return (
    <>
      <Canvas
        frameloop="demand"
        dpr={[1, quality === "high" ? 2 : 1.5]}
        shadows={{ type: THREE.PCFShadowMap }}
        gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
        camera={{ fov: FOV, near: 1, far: 420, position: [30, 60, 80] }}
        // The orbit controls claim every touch; vertical swipes belong to the page.
        className="touch-pan-y!"
        style={{ cursor: pointer ? "pointer" : "grab" }}
        aria-hidden
        tabIndex={-1}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => (e.preventDefault(), gl.domElement.isConnected && onLost()))}
      >
        <Scene {...props} />
        <Tags labels={labels} tags={tags} />
        {debug && <DebugReadout />}
      </Canvas>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((l) => (
          <span key={l.id} ref={(el) => { if (el) tags.set(l.id, el); else tags.delete(l.id); }} className="invisible absolute top-0 left-0 rounded-[2px] bg-ink/85 px-2 py-0.5 text-[0.85rem] leading-snug font-semibold whitespace-nowrap max-sm:text-[0.8rem]">
            {l.text}
          </span>
        ))}
      </div>
    </>
  );
}
