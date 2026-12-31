"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mirrorGlsl, noiseGlsl, world } from "@/features/factory/core/world";
import { noRaycast } from "@/features/factory/objects/geo";
import { machineMotion } from "@/store/machine-store";

/** Polished floor with a metre grid and measuring rings that fade out into the dark. */
export function Plinth({ radius }: { radius: number }) {
  const { geometry, material } = useMemo(
    () => ({
      geometry: new THREE.CircleGeometry(radius * 6, 72).rotateX(-Math.PI / 2),
      material: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uMirror: world.uMirror, uMirrorMatrix: world.uMirrorMatrix, uMirrorOn: world.uMirrorOn, uNoise: world.uNoise, uR: { value: radius }, uBeat: { value: 0 } },
        vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          uniform float uR, uBeat; varying vec3 vP;
          ${noiseGlsl}
          ${mirrorGlsl}
          float grid(vec2 p, float s, float w){ vec2 g = abs(fract(p / s - .5) - .5) * s; vec2 d = fwidth(p); vec2 l = 1. - smoothstep(d * w, d * (w + 1.), g); return max(l.x, l.y); }
          float ring(float r, float at, float w){ float d = fwidth(r); return 1. - smoothstep(d * w, d * (w + 1.), abs(r - at)); }
          void main(){
            float r = length(vP.xz);
            float far = 1. - smoothstep(uR * 1.1, uR * 5., r);
            float a = atan(vP.z, vP.x);
            vec3 ice = vec3(.62, .63, .65);
            float lines = grid(vP.xz, 1., .45) * .1 + grid(vP.xz, .25, .2) * .022;
            float rings = ring(r, uR * 1.02, .7) * .42 + ring(r, uR * 1.09, .4) * .25;
            // graduations between the two rings, a longer one every tenth
            float deg = fract(a / 6.28318 * 120.);
            float tenth = step(.5, fract(floor(a / 6.28318 * 120.) / 10.) * -1. + .55);
            float tick = step(abs(deg - .5), .08) * step(uR * (tenth > .5 ? 1.035 : 1.06), r) * step(r, uR * 1.09);
            float pulse = ring(r, uR * (1.02 + fract(uBeat * .12) * 2.6), 2.) * (1. - fract(uBeat * .12)) * .3;
            vec3 floorCol = vec3(.0125, .0127, .0132) * (.7 + .6 * vnoise(vP * 1.3));
            floorCol += floorMirror(vP, normalize(cameraPosition - vP), 1.15);
            floorCol += ice * (lines + rings + tick * .3 + pulse) * .34;
            gl_FragColor = vec4(floorCol, far);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    }),
    [radius],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(() => {
    material.uniforms.uBeat.value = machineMotion.t;
  });
  return <mesh geometry={geometry} material={material} position-y={-0.002} raycast={noRaycast} renderOrder={-1} />;
}
