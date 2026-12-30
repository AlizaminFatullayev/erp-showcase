import * as THREE from "three";

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
black.needsUpdate = true;

/** Values shared by every material in the running scene. */
export const world = {
  /** Mirror image of the hall, sampled by polished floors. */
  uMirror: { value: black as THREE.Texture },
  uMirrorMatrix: { value: new THREE.Matrix4() },
  uMirrorOn: { value: 0 },
  /** Lamps and screens exceed white when bloom is available to pick them up. */
  uBoost: { value: 1 },
  black,
};

/** Smooth 3D value noise, used for wear, polish and dissolves. */
export const noiseGlsl = /* glsl */ `
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float vnoise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;

/** Reflection seen in a polished floor. Streaks towards the viewer the way sealed concrete does. */
export const mirrorGlsl = /* glsl */ `
  uniform sampler2D uMirror; uniform mat4 uMirrorMatrix; uniform float uMirrorOn;
  vec3 floorMirror(vec3 p, vec3 viewDir, float polish){
    vec4 c = uMirrorMatrix * vec4(p, 1.);
    vec2 uv = c.xy / c.w;
    uv += (vec2(vnoise(p * 1.7), vnoise(p * 1.7 + 9.)) - .5) * .008;
    vec3 sum = vec3(0.); float w = 0.;
    for (int i = -3; i <= 3; i++) {
      float k = exp(-float(i * i) * .22);
      sum += textureLod(uMirror, uv + vec2(0., float(i) * .0055), 2.2).rgb * k; w += k;
    }
    float f = .24 + .76 * pow(1. - clamp(viewDir.y, 0., 1.), 3.);
    return sum / w * f * polish * uMirrorOn;
  }`;
