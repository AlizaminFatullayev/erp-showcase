"use client";

import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createMaterialSet, createUniforms, disposeMaterialSet } from "@/features/factory/core/materials";
import { MaterialsCtx, useStage } from "@/features/factory/hooks/use-scope";
import { Meshes, noRaycast, useBuilt } from "@/features/factory/objects/geo";
import { machineMotion, useMachineStore } from "@/store/machine-store";
import type { Anchors, MachineModel, MachineNode } from "../types";
import { createHoloMaterials } from "@/three/materials/hologram";
import { HoloMeshes } from "./hologram";
import { MachineNodes, RigCtx } from "./rig";

/** Tilted like a cut through a technical drawing. */
export const SCAN_NORMAL = new THREE.Vector3(1, 0.42, 0.12).normalize();

interface Layer {
  materials: ReturnType<typeof createMaterialSet>;
  holo: ReturnType<typeof createHoloMaterials>;
  scope: ReturnType<typeof createUniforms>;
  keep: { value: number };
  power: { value: number };
}
interface Kit {
  layer: (sys: string, shell: boolean) => Layer;
  /** World centre of each subsystem, for callouts and camera focus. */
  anchors: Anchors;
}
const KitCtx = createContext<Kit | null>(null);

const draw = (node: MachineNode) => <Assembly node={node} />;

function Assembly({ node }: { node: MachineNode }) {
  const kit = useContext(KitCtx)!;
  const built = useBuilt(node.build!);
  const ref = useRef<THREE.Group>(null);
  const { select, hover } = useMachineStore.getState();
  const all = useMachineStore((s) => s.view === "hologram");
  const l = kit.layer(node.sys, !!node.shell);

  const box = useMemo(() => ({ size: built.bounds.getSize(new THREE.Vector3()), centre: built.bounds.getCenter(new THREE.Vector3()) }), [built]);
  useEffect(() => {
    const size = box.size.length();
    const known = kit.anchors.get(node.sys);
    const group = ref.current!;
    // the largest visible-side piece speaks for its subsystem
    if (!known || size > known.size) kit.anchors.set(node.sys, { group, local: box.centre, size });
    return () => {
      if (kit.anchors.get(node.sys)?.group === group) kit.anchors.delete(node.sys);
    };
  }, [kit, node, box]);

  return (
    <group ref={ref}>
      <MaterialsCtx value={l.materials}>
        <Meshes built={built} />
      </MaterialsCtx>
      <group visible={!!node.shell || all}>
        <HoloMeshes built={built} materials={l.holo} />
      </group>
      {!node.shell && (
        <mesh
          visible={false}
          position={box.centre}
          onPointerOver={(e) => {
            e.stopPropagation();
            hover(node.sys);
          }}
          onPointerOut={() => hover(null)}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            select(node.sys);
          }}
        >
          <boxGeometry args={[box.size.x + 0.02, box.size.y + 0.02, box.size.z + 0.02]} />
        </mesh>
      )}
    </group>
  );
}

/** The machine itself, with its solid and hologram layers and the plane that divides them. */
export function Subject({ model, anchors }: { model: MachineModel; anchors: Anchors }) {
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useStage();
  const view = useMachineStore((s) => s.view);
  const system = useMachineStore((s) => s.system);
  const hovered = useMachineStore((s) => s.hovered);
  const exploded = useMachineStore((s) => s.exploded);

  const planes = useMemo(() => ({ shell: { value: new THREE.Vector4() }, inner: { value: new THREE.Vector4() }, beat: { value: 0 } }), []);
  /** How far each plane has been allowed to travel: 0 closed, 1 up to the visitor's scan line. */
  const reach = useRef({ shell: 0, inner: 0 });

  const layers = useRef(new Map<string, Layer>());
  const kit = useMemo<Kit>(
    () => ({
      anchors,
      layer: (sys, shell) => {
        const key = `${sys}|${shell}`;
        let l = layers.current.get(key);
        if (!l) {
          const scope = createUniforms();
          const keep = { value: 0 };
          const power = { value: 1 };
          const uScan = shell ? planes.shell : planes.inner;
          l = {
            scope,
            keep,
            power,
            materials: createMaterialSet(scope, { uScan, uKeep: keep }),
            holo: createHoloMaterials({ uScan, uKeep: keep, uPower: power, uBeat: planes.beat }),
          };
          layers.current.set(key, l);
        }
        return l;
      },
    }),
    [anchors, planes],
  );
  useEffect(() => {
    const all = layers.current;
    return () => {
      all.forEach((l) => {
        disposeMaterialSet(l.materials);
        l.holo.faces.dispose();
        l.holo.lines.dispose();
      });
      all.clear();
    };
  }, []);

  // View changes send the plane through the machine.
  useEffect(() => {
    const tween = gsap.to(reach.current, {
      shell: view === "solid" ? 0 : 1,
      inner: view === "hologram" ? 1 : 0,
      duration: reducedMotion ? 0 : 2.2,
      ease: "power2.inOut",
      onUpdate: invalidate,
    });
    return () => {
      tween.kill();
    };
  }, [view, invalidate, reducedMotion]);

  useEffect(() => {
    const tween = gsap.to(machineMotion, { explode: exploded ? 1 : 0, duration: reducedMotion ? 0 : 1.6, ease: "expo.inOut", onUpdate: invalidate });
    return () => {
      tween.kill();
    };
  }, [exploded, invalidate, reducedMotion]);

  // Selection: the chosen subsystem stays solid and lit, the rest steps back.
  useEffect(() => {
    const tl = gsap.timeline({ onUpdate: invalidate, defaults: { duration: reducedMotion ? 0 : 0.6, ease: "power2.out", overwrite: true } });
    layers.current.forEach((l, key) => {
      const [sys, shell] = key.split("|");
      const mine = sys === system;
      const near = sys === hovered;
      tl.to(l.scope.uDim, { value: system && !mine && !near ? 0.72 : 0 }, 0);
      tl.to(l.scope.uGlow, { value: near ? 0.7 : mine ? 0.32 : 0 }, 0);
      tl.to(l.keep, { value: mine && shell === "false" ? 1 : 0 }, 0);
      tl.to(l.power, { value: near ? 1.7 : mine ? 1.2 : system ? 0.42 : 1 }, 0);
    });
    return () => {
      tl.kill();
    };
  }, [system, hovered, invalidate, reducedMotion, view]);

  const half = useMemo(() => {
    const [w, h, d] = model.size;
    return (w * SCAN_NORMAL.x + h * SCAN_NORMAL.y + d * SCAN_NORMAL.z) / 2;
  }, [model]);

  useFrame(() => {
    const centre = SCAN_NORMAL.x * model.centre[0] + SCAN_NORMAL.y * model.centre[1] + SCAN_NORMAL.z * model.centre[2];
    const span = half * (1.08 + machineMotion.explode * 1.1);
    const at = (k: number) => centre - span - 0.3 + k * machineMotion.scan * (2 * span + 0.6);
    planes.shell.value.set(SCAN_NORMAL.x, SCAN_NORMAL.y, SCAN_NORMAL.z, at(reach.current.shell));
    planes.inner.value.set(SCAN_NORMAL.x, SCAN_NORMAL.y, SCAN_NORMAL.z, at(reach.current.inner));
    planes.beat.value = machineMotion.t;
  }, -0.5);

  const rig = useMemo(
    () => ({ read: () => ({ t: machineMotion.t % model.cycle, explode: machineMotion.explode }), draw, inner: true }),
    [model],
  );
  return (
    <KitCtx value={kit}>
      <RigCtx value={rig}>
        <MachineNodes nodes={model.nodes} />
      </RigCtx>
      <ScanFrame model={model} plane={planes.shell} half={half} />
    </KitCtx>
  );
}

/** Thin frame that marks where the scan plane currently cuts. */
function ScanFrame({ model, plane, half }: { model: MachineModel; plane: { value: THREE.Vector4 }; half: number }) {
  const ref = useRef<THREE.Group>(null);
  const { line, fill, material, sheet, turn } = useMemo(() => {
    const h = model.size[1] / 2 + 0.35;
    const d = model.size[2] / 2 + 0.4;
    const c = 0.16;
    const pts: number[] = [];
    const seg = (a: [number, number], b: [number, number]) => pts.push(0, a[0], a[1], 0, b[0], b[1]);
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        seg([sy * h, sz * d], [sy * (h - c), sz * d]);
        seg([sy * h, sz * d], [sy * h, sz * (d - c)]);
      }
    const line = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return {
      line,
      fill: new THREE.PlaneGeometry(d * 2, h * 2).rotateY(Math.PI / 2),
      material: new THREE.LineBasicMaterial({ color: new THREE.Color("#8fdcf4").multiplyScalar(1.6), transparent: true, depthWrite: false }),
      sheet: new THREE.MeshBasicMaterial({ color: "#5cc4ea", transparent: true, opacity: 0.012, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), SCAN_NORMAL),
    };
  }, [model]);
  useEffect(
    () => () => {
      line.dispose();
      fill.dispose();
      material.dispose();
      sheet.dispose();
    },
    [line, fill, material, sheet],
  );
  useFrame(() => {
    const g = ref.current!;
    const centre = SCAN_NORMAL.dot(new THREE.Vector3(...model.centre));
    const off = plane.value.w - centre;
    g.position.set(...model.centre).addScaledVector(SCAN_NORMAL, off);
    g.visible = Math.abs(off) < half * 1.02 && !useMachineStore.getState().system;
  });
  return (
    <group ref={ref} quaternion={turn}>
      <lineSegments geometry={line} material={material} raycast={noRaycast} renderOrder={5} />
      <mesh geometry={fill} material={sheet} raycast={noRaycast} renderOrder={5} />
    </group>
  );
}
