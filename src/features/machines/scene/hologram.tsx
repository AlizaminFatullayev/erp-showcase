"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Built } from "@/features/factory/core/builder";
import type { ScanUniforms } from "@/features/factory/core/materials";
import { world } from "@/features/factory/core/world";
import { noRaycast } from "@/features/factory/objects/geo";

export interface HoloUniforms {
  uScan: ScanUniforms["uScan"];
  uKeep: ScanUniforms["uKeep"];
  uPower: { value: number };
  uBeat: { value: number };
}

const vertex = /* glsl */ `
  varying vec3 vP; varying vec3 vN; varying vec3 vV;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.);
    vP = w.xyz;
    vec4 mv = viewMatrix * w;
    vV = -mv.xyz;
    #ifdef FACES
      vN = normalMatrix * normal;
    #endif
    gl_Position = projectionMatrix * mv;
  }`;

const fragment = /* glsl */ `
  uniform vec4 uScan; uniform float uKeep, uPower, uBeat, uBoost;
  varying vec3 vP; varying vec3 vN; varying vec3 vV;
  const vec3 ICE = vec3(.26, .72, .95);
  const vec3 CORE = vec3(.72, .93, 1.);
  void main(){
    float side = dot(vP, uScan.xyz) - uScan.w + uKeep * 40.;
    if (side > 0.) discard;
    float front = exp(side * 7.);
    // a slow band of light climbs the hologram
    float band = exp(-pow(fract(vP.y * .28 - uBeat * .16) - .5, 2.) * 90.);
    #ifdef FACES
      float rim = pow(1. - abs(dot(normalize(vV), normalize(vN))), 2.4);
      float raster = .75 + .25 * step(.5, fract(vP.y * 34.));
      vec3 c = ICE * (.004 + .085 * rim + .03 * front + .014 * band) * raster;
      gl_FragColor = vec4(c * uPower, 1.);
    #else
      vec3 c = mix(ICE, CORE, clamp(front + band * .5, 0., 1.)) * (.2 + .55 * front + .3 * band);
      gl_FragColor = vec4(c * uPower, 1.);
    #endif
    // without the bloom pass light adds up on screen directly, so it is drawn thinner
    gl_FragColor.rgb *= mix(.5, 1., step(1.5, uBoost));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createHoloMaterials(uniforms: HoloUniforms) {
  const common = {
    uniforms: { ...uniforms, uBoost: world.uBoost } as unknown as Record<string, THREE.IUniform>,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  };
  return {
    faces: new THREE.ShaderMaterial({ ...common, defines: { FACES: "" }, side: THREE.DoubleSide }),
    lines: new THREE.ShaderMaterial(common),
  };
}
export type HoloMaterials = ReturnType<typeof createHoloMaterials>;

/** The same geometry again, drawn as light: silhouettes, raster and every hard edge. */
export function HoloMeshes({ built, materials }: { built: Built; materials: HoloMaterials }) {
  const edges = useMemo(() => built.meshes.filter((m) => m.finish !== "emit").map((m) => new THREE.EdgesGeometry(m.geometry, 34)), [built]);
  useEffect(() => () => edges.forEach((g) => g.dispose()), [edges]);
  return (
    <>
      {built.meshes.map((m) => (
        <mesh key={m.finish} geometry={m.geometry} material={materials.faces} raycast={noRaycast} renderOrder={3} />
      ))}
      {edges.map((g, i) => (
        <lineSegments key={i} geometry={g} material={materials.lines} raycast={noRaycast} renderOrder={4} />
      ))}
    </>
  );
}
