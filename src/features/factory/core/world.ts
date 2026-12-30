import * as THREE from "three";

const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
black.needsUpdate = true;

/** Random values on a repeating 32-cell lattice. Reading them from a texture costs a fraction of hashing them per pixel. */
const lattice = (() => {
  const n = 32;
  const data = new Uint8Array(n * n * n);
  let s = 9301;
  for (let i = 0; i < data.length; i++) {
    s = (s * 16807) % 2147483647;
    data[i] = s & 255;
  }
  const t = new THREE.Data3DTexture(data, n, n, n);
  t.format = THREE.RedFormat;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
})();

/** Values shared by every material in the running scene. */
export const world = {
  /** Mirror image of the hall, sampled by polished floors. */
  uMirror: { value: black as THREE.Texture },
  uMirrorMatrix: { value: new THREE.Matrix4() },
  uMirrorOn: { value: 0 },
  /** Lamps and screens exceed white when bloom is available to pick them up. */
  uBoost: { value: 1 },
  uNoise: { value: lattice },
  /** 1 where the hall's warm and cool pools of light are wanted. */
  uPools: { value: 0 },
  black,
};

/** Smooth 3D value noise, used for wear, polish and dissolves. */
export const noiseGlsl = /* glsl */ `
  uniform mediump sampler3D uNoise;
  float vnoise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return textureLod(uNoise, (i + f + .5) / 32., 0.).r;
  }`;

/**
 * Three hanging lamps, two warm and one cool. They cost a few multiplications each,
 * where real point lights would run the full reflection model for every pixel of the plant.
 */
export const poolsGlsl = /* glsl */ `
  uniform float uPools;
  vec3 pool(vec3 at, vec3 colour, vec3 p, vec3 n){
    vec3 d = at - p; float r2 = dot(d, d);
    float edge = max(0., 1. - r2 * r2 / 810000.);
    return colour * (max(0., dot(n, d) * inversesqrt(r2)) * edge * edge / pow(max(r2, 1.), .8));
  }
  vec3 pools(vec3 p, vec3 n){
    return pool(vec3(-8., 11., 9.), vec3(60.5, 26.4, 8.4), p, n)
         + pool(vec3(26., 11., 4.), vec3(54.1, 23.6, 7.5), p, n)
         + pool(vec3(-27., 11., 10.), vec3(16.4, 30.6, 47.7), p, n);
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
