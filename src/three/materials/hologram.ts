import * as THREE from "three";
import type { ScanUniforms } from "@/features/factory/core/materials";
import { world } from "@/features/factory/core/world";

/*
 * Every material that looks like light is written here and nowhere else. If the site moves
 * to WebGPU, these few shaders are what has to be rewritten in TSL.
 */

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
  const vec3 ICE = vec3(.60, .63, .67);
  const vec3 CORE = vec3(.95, .95, .94);
  void main(){
    float side = dot(vP, uScan.xyz) - uScan.w + uKeep * 40.;
    if (side > 0.) discard;
    float front = exp(side * 7.);
    // a slow band of light climbs the hologram
    float band = exp(-pow(fract(vP.y * .28 - uBeat * .16) - .5, 2.) * 90.);
    #ifdef FACES
      float rim = pow(1. - abs(dot(normalize(vV), normalize(vN))), 2.4);
      vec3 c = ICE * (.005 + .09 * rim + .012 * front + .006 * band);
      gl_FragColor = vec4(c * uPower, 1.);
    #else
      vec3 c = mix(ICE, CORE, clamp(front + band * .3, 0., 1.)) * (.2 + .18 * front + .07 * band);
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

/** Covers of a machine seen as clear glass: bright where the surface turns away, almost nothing face on. */
export function createXrayMaterials() {
  const faces = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main(){
        float rim = pow(1. - abs(dot(normalize(vV), normalize(vN))), 2.2);
        gl_FragColor = vec4(vec3(.62, .66, .70), .035 + .3 * rim);
        #include <colorspace_fragment>
      }`,
  });
  const lines = new THREE.LineBasicMaterial({ color: "#c9ced3", transparent: true, opacity: 0.38, depthWrite: false });
  return { faces, lines, dispose: () => (faces.dispose(), lines.dispose()) };
}
