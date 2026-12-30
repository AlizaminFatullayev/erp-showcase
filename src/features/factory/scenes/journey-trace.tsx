"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFactoryStore } from "@/store/factory-store";
import type { BuildFn } from "../core/builder";
import { stageMotion } from "../core/clock";
import { createMaterialSet, createUniforms, disposeMaterialSet } from "../core/materials";
import { journeyStops } from "../data/zones";
import { MaterialsCtx } from "../hooks/use-scope";
import { Geo, noRaycast } from "../objects/geo";

/** Waypoints between stops follow the aisles, so the material never crosses a machine. */
const legs: [number, number][][] = [
  [[-27, 27], [-27, 8.5]],
  [[-27, 8.5], [-20.2, 8.5], [-20.2, -4.6], [-24, -4.6], [-24, -8]],
  [[-24, -8], [-17.2, -8], [-17.2, -9], [4, -9]],
  [[4, -9], [-17.2, -9], [-17.2, 0.2], [-4, 0.2]],
  [[-4, 0.2], [8.8, 0.2], [8.8, 9.4], [11, 9.4], [11, 12.4]],
  [[11, 12.4], [11, 9.4], [20, 9.4], [20, 0.5], [21.5, 0.5]],
  [[21.5, 0.5], [20, 0.5], [20, -8], [28, -8]],
  [[28, -8], [20, -8], [20, 9.2], [28, 9.2], [28, 19]],
  [[28, 19], [28, 9.2], [18.9, 9.2], [18.9, -9], [-9, -9]],
];

const crate: BuildFn = (b) => {
  b.inst("pallet-wrapped", 0, 0, 0, 0, 1.15);
  b.torus("limeLight", 1.15, 0.05, 0, 0.06, 0, "y");
};

/** The path a batch takes across the floor, drawn as it is travelled. */
export function JourneyTrace() {
  const active = useFactoryStore((s) => s.phase === "journey" && !s.inspecting);
  const { geometry, material, marks, curve, ends } = useMemo(() => {
    const curve = new THREE.CurvePath<THREE.Vector3>();
    const ends = [0];
    let total = 0;
    for (const leg of legs) {
      for (let i = 1; i < leg.length; i++) {
        const a = new THREE.Vector3(leg[i - 1][0], 0.12, leg[i - 1][1]);
        const c = new THREE.Vector3(leg[i][0], 0.12, leg[i][1]);
        curve.add(new THREE.LineCurve3(a, c));
        total += a.distanceTo(c);
      }
      ends.push(total);
    }
    // one flat ribbon, revealed in the shader by distance travelled
    const pos: number[] = [];
    const along: number[] = [];
    let run = 0;
    for (const seg of curve.curves as THREE.LineCurve3[]) {
      const d = new THREE.Vector3().subVectors(seg.v2, seg.v1);
      const len = d.length();
      d.normalize();
      const n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(0.14);
      const a = seg.v1.clone().addScaledVector(d, -0.14);
      const c = seg.v2.clone().addScaledVector(d, 0.14);
      const q = [a.clone().add(n), a.clone().sub(n), c.clone().sub(n), c.clone().add(n)];
      for (const i of [0, 2, 1, 0, 3, 2]) {
        pos.push(q[i].x, q[i].y, q[i].z);
        along.push(run + (i < 2 ? 0 : len));
      }
      run += len;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("along", new THREE.Float32BufferAttribute(along, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uAt: { value: 0 }, uColor: { value: new THREE.Color("#c6f432") } },
      vertexShader: `attribute float along; varying float vA; void main(){ vA = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `uniform float uAt; uniform vec3 uColor; varying float vA;
        void main(){ if (vA > uAt) discard; float tail = smoothstep(uAt - 60., uAt, vA); gl_FragColor = vec4(uColor, .18 + .75 * tail);
        #include <colorspace_fragment>
        }`,
    });
    const uniforms = createUniforms();
    return { geometry, material, marks: createMaterialSet(uniforms), curve, ends };
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      disposeMaterialSet(marks);
    },
    [geometry, material, marks],
  );

  const token = useRef<THREE.Group>(null);
  const line = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!active || !token.current || !line.current) return;
    const j = THREE.MathUtils.clamp(stageMotion.journey, 0, journeyStops.length - 1);
    const i = Math.min(Math.floor(j), ends.length - 2);
    const at = THREE.MathUtils.lerp(ends[i], ends[i + 1], j - i);
    (line.current.material as THREE.ShaderMaterial).uniforms.uAt.value = at;
    const p = curve.getPointAt(THREE.MathUtils.clamp(at / ends[ends.length - 1], 0, 1));
    token.current.position.set(p.x, 0, p.z);
  });

  return (
    <group visible={active}>
      <mesh ref={line} geometry={geometry} material={material} raycast={noRaycast} />
      <group ref={token}>
        <MaterialsCtx value={marks}>
          <Geo build={crate} />
        </MaterialsCtx>
      </group>
    </group>
  );
}
