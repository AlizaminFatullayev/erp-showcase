import * as THREE from "three";
import type { Finish } from "./palette";

/**
 * Interaction state is drawn in the shader, not by swapping materials: every zone
 * and part owns one small set of uniforms, and all of them share compiled programs.
 */
export interface ScopeUniforms {
  /** 0 to 1: pushes the surface back into the dark. */
  uDim: { value: number };
  /** 0 to 1: lime rim light. */
  uGlow: { value: number };
  /** 0 to 1: dithered dissolve. */
  uFade: { value: number };
}

export const createUniforms = (): ScopeUniforms => ({
  uDim: { value: 0 },
  uGlow: { value: 0 },
  uFade: { value: 0 },
});

const LIME = new THREE.Color("#c6f432");

function patch(material: THREE.Material, uniforms: ScopeUniforms, lit: boolean) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uLime: { value: LIME } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wPos = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wPos = instanceMatrix * wPos;
        #endif
        vWPos = (modelMatrix * wPos).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWPos;
        uniform float uDim, uGlow, uFade;
        uniform vec3 uLime;
        float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
        float bayer8(vec2 a){ return ((bayer2(.25*a)*.25 + bayer2(.5*a))*.25 + bayer2(a)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        if (uFade > 0.0 && bayer8(gl_FragCoord.xy) < uFade * 1.02) discard;
        ${
          lit
            ? `// grounded contact shade and a trace of wear
        diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(-0.05, 0.9, vWPos.y));
        diffuseColor.rgb *= 0.95 + 0.1 * h31(floor(vWPos * 7.0));`
            : ""
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        float lum = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(lum) * vec3(.17, .19, .2), uDim);
        ${
          lit
            ? `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(normal))), 2.0);
        gl_FragColor.rgb += uLime * uGlow * (0.05 + 0.55 * rim);`
            : ""
        }`,
      );
  };
  material.customProgramCacheKey = () => `factory-${lit}`;
}

export type MaterialSet = Record<Finish, THREE.Material>;

export function createMaterialSet(uniforms: ScopeUniforms): MaterialSet {
  const set: MaterialSet = {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.82 }),
    glass: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    emit: new THREE.MeshBasicMaterial({ vertexColors: true }),
  };
  for (const key of Object.keys(set) as Finish[]) patch(set[key], uniforms, key !== "emit");
  return set;
}

export const disposeMaterialSet = (set: MaterialSet) =>
  Object.values(set).forEach((m) => m.dispose());
