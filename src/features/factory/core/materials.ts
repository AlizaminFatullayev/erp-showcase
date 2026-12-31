import * as THREE from "three";
import type { Finish } from "./palette";
import { mirrorGlsl, noiseGlsl, poolsGlsl, world } from "./world";

/**
 * Interaction state is drawn in the shader, not by swapping materials: every zone
 * and part owns one small set of uniforms, and all of them share compiled programs.
 */
export interface ScopeUniforms {
  /** 0 to 1: pushes the surface back into the dark. */
  uDim: { value: number };
  /** 0 to 1: ice rim light. */
  uGlow: { value: number };
  /** 0 to 1: dithered dissolve. */
  uFade: { value: number };
}

/** A plane that sweeps through a machine: solid on one side, hologram on the other. */
export interface ScanUniforms {
  /** World normal and distance. Surfaces behind it are not drawn. */
  uScan: { value: THREE.Vector4 };
  /** Pushes the plane away for assemblies that stay solid. */
  uKeep: { value: number };
}

export const createUniforms = (): ScopeUniforms => ({
  uDim: { value: 0 },
  uGlow: { value: 0 },
  uFade: { value: 0 },
});

const ACCENT = new THREE.Color("#e4dccf");

function patch(material: THREE.Material, uniforms: ScopeUniforms, finish: Finish, scan?: ScanUniforms) {
  const lit = finish !== "emit";
  const floor = finish === "paint";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, scan, { uAccent: { value: ACCENT } }, { uMirror: world.uMirror, uMirrorMatrix: world.uMirrorMatrix, uMirrorOn: world.uMirrorOn, uBoost: world.uBoost, uNoise: world.uNoise, uPools: world.uPools });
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
        uniform vec3 uAccent;
        uniform float uBoost;
        ${scan ? "uniform vec4 uScan; uniform float uKeep;" : ""}
        ${noiseGlsl}
        ${lit ? poolsGlsl : ""}
        ${floor ? mirrorGlsl : ""}
        float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
        float bayer8(vec2 a){ return ((bayer2(.25*a)*.25 + bayer2(.5*a))*.25 + bayer2(a)); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        ${
          scan
            ? `float scanSide = dot(vWPos, uScan.xyz) - uScan.w + uKeep * 40.;
        if (scanSide + (vnoise(vWPos * 38.) - .5) * .05 < 0.) discard;`
            : ""
        }
        if (uFade > 0.0 && bayer8(gl_FragCoord.xy) < uFade * 1.02) discard;
        ${
          lit
            ? `// grounded contact shade and a trace of wear
        diffuseColor.rgb *= mix(0.7, 1.0, smoothstep(-0.05, 0.9, vWPos.y));
        diffuseColor.rgb *= 0.9 + 0.2 * vnoise(vWPos * 2.3);`
            : ""
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        // handling marks: polish is never even
        roughnessFactor *= 0.78 + 0.5 * vnoise(vWPos * vec3(3.1, 9.0, 3.1));`,
      )
      .replace(
        "#include <opaque_fragment>",
        `#include <opaque_fragment>
        ${
          floor
            ? `if (vWPos.y < 0.035 && vWPos.y > -0.3) {
          float polish = 0.55 + 0.45 * smoothstep(0.25, 0.75, vnoise(vWPos * 0.45));
          gl_FragColor.rgb += floorMirror(vWPos, normalize(cameraPosition - vWPos), polish);
        }`
            : ""
        }
        ${lit ? "if (uPools > 0.) gl_FragColor.rgb += diffuseColor.rgb * (1. - .82 * metalnessFactor) * pools(vWPos, inverseTransformDirection(normalize(normal), viewMatrix));" : ""}
        ${lit ? "" : "gl_FragColor.rgb *= uBoost;"}
        ${scan ? "gl_FragColor.rgb += uAccent * (exp(-scanSide * 60.) * 1.7 + exp(-scanSide * 7.) * .07);" : ""}
        float lum = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(lum) * vec3(.17, .19, .2), uDim);
        ${
          lit
            ? `float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normalize(normal))), 2.0);
        gl_FragColor.rgb += uAccent * uGlow * (0.025 + 0.6 * rim);`
            : ""
        }`,
      );
  };
  material.customProgramCacheKey = () => `factory-${floor ? "floor" : lit}${scan ? "-scan" : ""}`;
}

export type MaterialSet = Record<Finish, THREE.Material>;

export function createMaterialSet(uniforms: ScopeUniforms, scan?: ScanUniforms): MaterialSet {
  const surface = (roughness: number, metalness: number, envMapIntensity = 1) =>
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, envMapIntensity });
  const set: MaterialSet = {
    paint: surface(0.7, 0.02),
    gloss: surface(0.36, 0.12, 1.15),
    metal: surface(0.36, 0.95, 1.2),
    chrome: surface(0.16, 1, 1.35),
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
  for (const key of Object.keys(set) as Finish[]) patch(set[key], uniforms, key, scan);
  return set;
}

export const disposeMaterialSet = (set: MaterialSet) =>
  Object.values(set).forEach((m) => m.dispose());
