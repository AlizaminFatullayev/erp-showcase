import * as THREE from "three";

export type Light = "day" | "evening";

export interface LightSetup {
  sun: THREE.Vector3;
  sunColour: string;
  sunPower: number;
  ambient: number;
  zenith: string;
  horizon: string;
  ground: string;
  haze: number;
  lamps: number;
  night: number;
  exposure: number;
}

export const lights: Record<Light, LightSetup> = {
  day: { sun: new THREE.Vector3(0.66, 0.5, 0.5).normalize(), sunColour: "#ffe3bf", sunPower: 5, ambient: 0.72, zenith: "#3f6a96", horizon: "#ccd8de", ground: "#8b9a86", haze: 0.00062, lamps: 0.8, night: 0, exposure: 0.95 },
  evening: { sun: new THREE.Vector3(-0.82, 0.13, 0.42).normalize(), sunColour: "#ffb58a", sunPower: 1.25, ambient: 0.62, zenith: "#223552", horizon: "#8f8c96", ground: "#2a2d31", haze: 0.0011, lamps: 1, night: 1, exposure: 1.02 },
};

/** Sky dome: gradient, haze towards the sun and thin high cloud. Also lights the scene through its reflection map. */
export function createSky() {
  const uniforms = {
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGround: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3() },
    uSunCol: { value: new THREE.Color() },
    uCloud: { value: 1 },
    /** 1 when a machine is shown alone, against a quiet backdrop. */
    uStudio: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir; uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunCol; uniform float uCloud, uStudio;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.07 + 3.1; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.);
        vec3 c = mix(uHorizon, uZenith, 1. - exp(-up * 3.6));
        float s = max(dot(d, uSunDir), 0.);
        c += uSunCol * (pow(s, 6.) * .16 + pow(s, 90.) * .5 + pow(s, 2600.) * 22.);
        if (d.y > .01) {
          vec2 q = d.xz / (d.y + .16);
          float k = fbm(q * vec2(.9, 2.1) + fbm(q * 1.3) * .9);
          float veil = smoothstep(.46, .86, k) * smoothstep(.01, .22, d.y) * uCloud;
          c = mix(c, mix(uHorizon * 1.12, uSunCol, .18 + .4 * pow(s, 3.)), veil * .62);
        }
        // Land beyond the modelled country closes in haze, then turns to ground light.
        c = mix(c, uHorizon * .92, smoothstep(.004, -.004, d.y));
        c = mix(c, uGround, smoothstep(-.05, -.3, d.y));
        vec3 room = mix(vec3(.075, .08, .087), vec3(.2, .212, .225), smoothstep(-.5, .55, d.y));
        gl_FragColor = vec4(mix(c, room, uStudio), 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  const apply = (l: LightSetup) => {
    uniforms.uZenith.value.set(l.zenith);
    uniforms.uHorizon.value.set(l.horizon);
    uniforms.uGround.value.set(l.ground);
    uniforms.uSunDir.value.copy(l.sun);
    uniforms.uSunCol.value.set(l.sunColour).multiplyScalar(Math.min(1, l.sunPower / 4));
  };
  return { mesh, uniforms, apply, dispose: () => (mesh.geometry.dispose(), material.dispose()) };
}

/** Reflection map of the sky, without the sun's disc: the sun is a real light. */
export function skyEnvironment(gl: THREE.WebGLRenderer, light: LightSetup) {
  const sky = createSky();
  sky.apply(light);
  sky.uniforms.uSunCol.value.multiplyScalar(0.25);
  const scene = new THREE.Scene();
  scene.add(sky.mesh);
  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0, 0.1, 10);
  pmrem.dispose();
  sky.dispose();
  return target;
}
