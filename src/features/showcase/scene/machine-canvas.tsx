"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Finish } from "@/features/factory/core/palette";
import { castsShadow } from "@/features/factory/objects/geo";
import type { Quality } from "@/features/factory/types";
import { useViewerStore } from "@/store/viewer-store";
import { createXrayMaterials } from "@/three/materials/hologram";
import { createSurfaces, disposeSurfaces } from "@/three/materials/surfaces";
import type { Machine } from "../data/schema";
import type { Camera } from "../lib/viewer-url";
import { DebugReadout, debugging } from "./debug";
import { loadModel } from "./gltf";
import { Orbit, type View } from "./orbit";
import { Studio } from "./studio";

export type Pins = Map<string, HTMLElement>;

interface Props {
  machine: Machine;
  quality: Quality;
  reducedMotion: boolean;
  /** Camera from a shared link. */
  camera: Camera | null;
  pins: Pins;
  onProgress: (p: number) => void;
  onLost: () => void;
  onRead: (read: () => View) => void;
}

interface Piece {
  mesh: THREE.Mesh;
  finish: Finish;
  shell: boolean;
  edges?: THREE.LineSegments;
}

/** Finds the named parts in a loaded model once, so nothing has to be searched while drawing. */
function takeApart(source: THREE.Group) {
  const root = source.clone();
  const pieces: Piece[] = [];
  const parts = new Map<string, THREE.Object3D[]>();
  const anchors = new Map<string, { object: THREE.Object3D; point: THREE.Vector3; size: number }>();
  root.updateMatrixWorld(true);
  const claim = (key: string, object: THREE.Object3D, box: THREE.Box3) => {
    const size = box.getSize(new THREE.Vector3()).length();
    const known = anchors.get(key);
    if (!known || size > known.size) anchors.set(key, { object, size, point: object.worldToLocal(box.getCenter(new THREE.Vector3())) });
  };
  root.traverse((o) => {
    const { sys, part, shell } = o.userData as { sys?: string; part?: string; shell?: boolean };
    if (part) parts.set(part, [...(parts.get(part) ?? []), o]);
    if (!sys) return;
    // covers are too large to point at, unless a subsystem has nothing else
    const box = new THREE.Box3().setFromObject(o);
    if (!shell) claim(sys, o, box);
    else if (!anchors.has(sys)) claim(sys, o, box);
    o.traverse((m) => {
      if (m instanceof THREE.Mesh) pieces.push({ mesh: m, finish: (m.material as THREE.Material).name as Finish, shell: !!shell });
    });
  });
  const bounds = new THREE.Box3().setFromObject(root);
  return { root, pieces, parts, anchors, bounds };
}

const ignore = () => null;

function Body({ source, machine, pins, onReady, onLost }: { source: THREE.Group; machine: Machine; pins: Pins; onReady: () => void; onLost: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const view = useViewerStore((s) => s.view);
  const cut = useViewerStore((s) => s.cut);
  const axes = useViewerStore((s) => s.axes);

  const [kit] = useState(() => {
    const depth = { value: 0 };
    return { depth, solid: createSurfaces(), cut: createSurfaces(depth), xray: createXrayMaterials(), ...takeApart(source) };
  });
  useEffect(() => () => {
    disposeSurfaces(kit.solid);
    disposeSurfaces(kit.cut);
    kit.xray.dispose();
    kit.pieces.forEach((p) => p.edges?.geometry.dispose());
  }, [kit]);

  // Every shader is compiled while the picture is still up, so switching views later costs one frame.
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let gone = false;
    const sample = new THREE.BoxGeometry();
    sample.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(sample.attributes.position.count * 3), 3));
    const all = new THREE.Group();
    for (const m of [...Object.values(kit.solid), ...Object.values(kit.cut), kit.xray.faces]) all.add(new THREE.Mesh(sample, m));
    all.add(new THREE.LineSegments(sample, kit.xray.lines));
    gl.compileAsync(all, camera, scene).then(() => {
      if (gone) return;
      invalidate();
      onReady();
    }, () => !gone && onLost());
    return () => {
      gone = true;
      sample.dispose();
    };
  }, [kit, gl, scene, camera, invalidate, onReady, onLost]);

  // One pass over the pieces; every material already exists and is compiled.
  useEffect(() => {
    const glass = view === "xray" || view === "envelope";
    for (const p of kit.pieces) {
      p.mesh.raycast = ignore;
      p.mesh.material = p.shell && glass ? kit.xray.faces : view === "section" ? kit.cut[p.finish] : kit.solid[p.finish];
      p.mesh.castShadow = !(p.shell && view !== "solid") && castsShadow(p.finish);
      p.mesh.receiveShadow = true;
      p.mesh.renderOrder = p.shell && glass ? 3 : 0;
      if (p.shell && glass && !p.edges && p.finish !== "emit") {
        p.edges = new THREE.LineSegments(new THREE.EdgesGeometry(p.mesh.geometry, 34), kit.xray.lines);
        p.edges.raycast = ignore;
        p.edges.renderOrder = 4;
        p.mesh.add(p.edges);
      }
      if (p.edges) p.edges.visible = glass;
    }
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [view, kit, gl, invalidate]);

  useEffect(() => {
    const { min, max } = kit.bounds;
    kit.depth.value = max.z + 0.02 - (cut / 100) * (max.z - min.z + 0.04);
    invalidate();
  }, [cut, kit, invalidate]);

  useEffect(() => {
    for (const k of machine.kinematics ?? []) {
      const value = Math.min(k.max, Math.max(k.min, axes[k.axis] ?? k.home));
      const at = k.origin + (k.sign * value) / (k.unit === "mm" ? 1000 : 180 / Math.PI);
      for (const o of kit.parts.get(k.partId) ?? []) {
        if (k.dof === "rx" || k.dof === "ry" || k.dof === "rz") o.rotation[k.dof[1] as "x" | "y" | "z"] = at;
        else o.position[k.dof] = at;
      }
    }
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [axes, machine, kit, gl, invalidate]);

  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    kit.root.updateMatrixWorld();
    const placed: { el: HTMLElement; x: number; y: number }[] = [];
    for (const h of machine.hotspots) {
      const el = pins.get(h.id);
      const a = kit.anchors.get(h.partId);
      if (!el || !a) continue;
      placed.push({ el, ...place(el, v.copy(a.point).applyMatrix4(a.object.matrixWorld).project(camera), size) });
    }
    // Names that would cover each other move apart; the dots stay on their parts.
    placed.sort((a, b) => a.y - b.y);
    placed.forEach((p, i) => {
      let y = p.y;
      for (const q of placed.slice(0, i)) if (Math.abs(q.x - p.x) < 170 && y < q.y + 27) y = q.y + 27;
      p.el.style.setProperty("--shift", `${(y - p.y).toFixed(0)}px`);
      p.y = y;
    });
  });
  return <primitive object={kit.root} />;
}

function place(el: HTMLElement, v: THREE.Vector3, size: { width: number; height: number }) {
  const inside = v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98;
  el.style.visibility = inside ? "visible" : "hidden";
  const x = (v.x * 0.5 + 0.5) * size.width;
  const y = (-v.y * 0.5 + 0.5) * size.height;
  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  return { x, y };
}

/** The space the tool can reach, drawn as glass with its edges measured. */
function Envelope({ envelope, pins }: { envelope: Machine["envelope"]; pins: Pins }) {
  const { fill, line, shape, wire } = useMemo(() => {
    const [w, h, d] = envelope.size;
    const shape = envelope.kind === "box" ? new THREE.BoxGeometry(w, h, d) : new THREE.SphereGeometry(w, 48, 20, 0, Math.PI * 2, 0, Math.acos(-envelope.centre[1] / w));
    return {
      shape,
      wire: envelope.kind === "box" ? new THREE.EdgesGeometry(shape) : new THREE.WireframeGeometry(new THREE.SphereGeometry(w, 24, 10, 0, Math.PI * 2, 0, Math.acos(-envelope.centre[1] / w))),
      fill: new THREE.MeshBasicMaterial({ color: "#cda870", transparent: true, opacity: envelope.kind === "box" ? 0.2 : 0.05, side: THREE.DoubleSide, depthWrite: false }),
      line: new THREE.LineBasicMaterial({ color: "#e3c594", transparent: true, opacity: envelope.kind === "box" ? 1 : 0.22, depthTest: envelope.kind !== "box" }),
    };
  }, [envelope]);
  useEffect(() => () => [fill, line, shape, wire].forEach((x) => x.dispose()), [fill, line, shape, wire]);
  const group = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    const [w, h, d] = envelope.size;
    const at: [number, number, number][] = envelope.kind === "box" ? [[0, -h / 2, d / 2], [w / 2, 0, d / 2], [w / 2, -h / 2, 0]] : [[0, 0, 0], [0, h, 0], [0, 0, 0]];
    envelope.labels.forEach((text, i) => {
      const el = text && pins.get(`dim-${i}`);
      if (el) place(el, v.set(...at[i]).applyMatrix4(group.current!.matrixWorld).project(camera), size);
    });
  });
  return (
    <group ref={group} position={envelope.centre} rotation-x={envelope.rotationX}>
      <mesh geometry={shape} material={fill} renderOrder={6} raycast={ignore} />
      <lineSegments geometry={wire} material={line} renderOrder={7} raycast={ignore} />
    </group>
  );
}

function Scene({ machine, reducedMotion, camera, pins, onProgress, onLost, onRead }: Props) {
  const [source, setSource] = useState<THREE.Group | null>(null);
  const size = useThree((s) => s.size);
  const view = useViewerStore((s) => s.view);
  const command = useViewerStore((s) => s.command);
  useEffect(() => {
    let gone = false;
    onProgress(0.15);
    loadModel(machine.modelUrl, (p) => !gone && onProgress(0.15 + p * 0.55)).then((g) => !gone && setSource(g), () => !gone && onLost());
    return () => {
      gone = true;
    };
  }, [machine.modelUrl, onProgress, onLost]);
  const ready = useCallback(() => onProgress(1), [onProgress]);

  const box = useMemo(() => (source ? new THREE.Box3().setFromObject(source) : null), [source]);
  const aspect = size.width / size.height;
  const wide = view === "envelope" && machine.envelope.kind === "reach";
  const home = useMemo((): View => {
    if (!box) return { target: [0, 1.2, 0], distance: 12, azimuth: 0.5, polar: 1.24 };
    const s = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const across = wide ? machine.envelope.size[0] * 2 : s.x * 0.92 + s.z * 0.5;
    const up = wide ? machine.envelope.size[0] + 1.2 : s.y + s.z * 0.3;
    const half = Math.tan(THREE.MathUtils.degToRad(12));
    const distance = Math.max(across / 2 / (half * aspect * 0.94), up / 2 / (half * 0.9));
    if (view === "envelope" && !wide && !camera) return { target: machine.envelope.centre, distance: distance * 0.6, azimuth: 0.5, polar: 1.15 };
    const base: View = { target: [wide ? 0 : c.x, wide ? 1.6 : c.y, wide ? 0 : c.z], distance, azimuth: 0.5, polar: 1.24 };
    return camera ? { ...base, azimuth: camera[0], polar: camera[1], distance: camera[2] } : base;
  }, [box, aspect, wide, view, machine, camera]);

  return (
    <>
      <Studio background="#101012" reach={4.5} stamp={source} intensity={0.9} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.004} receiveShadow raycast={ignore}>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color="#161618" roughness={0.75} />
      </mesh>
      <gridHelper args={[14, 14, "#333337", "#202024"]} />
      <fog attach="fog" args={["#101012", home.distance * 0.95, home.distance * 1.7]} />
      {source && <Body key={source.uuid} source={source} machine={machine} pins={pins} onReady={ready} onLost={onLost} />}
      {view === "envelope" && <Envelope envelope={machine.envelope} pins={pins} />}
      <Orbit view={home} command={command} reducedMotion={reducedMotion} near={home.distance * 0.35} far={home.distance * 1.4} maxPolar={1.5} onRead={onRead} />
    </>
  );
}

export default function MachineCanvas(props: Props) {
  const [debug] = useState(debugging);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, props.quality === "high" ? 2 : 1.5]}
      shadows={{ type: THREE.PCFShadowMap }}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 24, near: 0.1, far: 120, position: [6, 4, 11] }}
      // The orbit controls claim every touch; vertical swipes belong to the page.
      className="touch-pan-y!"
      style={{ cursor: "grab" }}
      aria-hidden
      tabIndex={-1}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", (e) => (e.preventDefault(), gl.domElement.isConnected && props.onLost()))}
    >
      <Scene {...props} />
      {debug && <DebugReadout />}
    </Canvas>
  );
}
