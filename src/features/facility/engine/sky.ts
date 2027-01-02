import * as THREE from "three";
import { surfaces } from "./surfaces";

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
  /** The same inside a hall. */
  indoors: number;
}

export const lights: Record<Light, LightSetup> = {
  day: { sun: new THREE.Vector3(0.66, 0.5, 0.5).normalize(), sunColour: "#fff0dc", sunPower: 5, ambient: 1, zenith: "#3f6a96", horizon: "#c3cfd6", ground: "#86887c", haze: 0.00034, lamps: 1, night: 0, exposure: 0.95, indoors: 0.68 },
  evening: { sun: new THREE.Vector3(-0.82, 0.13, 0.42).normalize(), sunColour: "#ffcaa4", sunPower: 1.7, ambient: 0.8, zenith: "#223552", horizon: "#9a97a0", ground: "#2a2d31", haze: 0.0005, lamps: 1, night: 1, exposure: 1.02, indoors: 0.68 },
};

/** Sky dome: computed daylight with cloud and hills (art/textures/sky.py). Also lights the scene through its reflection map. */
export function createSky() {
  const uniforms = {
    tSky: surfaces.tSky,
    uZenith: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGround: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3() },
    uSunCol: { value: new THREE.Color() },
    /** 0 for the daylight picture as it is, 1 graded to the colours of the evening. */
    uDusk: { value: 0 },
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
      varying vec3 vDir; uniform sampler2D tSky; uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunCol; uniform float uDusk, uStudio;
      void main(){
        vec3 d = normalize(vDir);
        // art/textures/sky.py: rows are 90 degrees x v^1.6, values the root of a quarter of the light.
        float el = max(asin(clamp(d.y, -1., 1.)), .0005);
        vec3 c = textureLod(tSky, vec2(atan(d.z, d.x) / 6.2831853, pow(el / 1.5707963, 1. / 1.6)), 0.).rgb;
        c = c * c * 4.;
        // Distance takes the colour out of the hills.
        c = mix(c, uHorizon, .62 * smoothstep(.085, .005, el));
        float s = max(dot(d, uSunDir), 0.);
        float l = dot(c, vec3(.3, .5, .2));
        vec3 dusk = mix(uHorizon, uZenith, 1. - exp(-max(d.y, 0.) * 3.2)) * (.45 + .75 * l) + uSunCol * (pow(s, 5.) * .5 * l + pow(s, 60.) * .5);
        c = mix(c, dusk, uDusk);
        c += uSunCol * (pow(s, 900.) * 2. + pow(s, 9000.) * 30.);
        // Mist over the plain, in the colour the far fields fade to.
        c = mix(c, uHorizon * .92 + uSunCol * pow(s, 5.) * .3 * uDusk, .94 * smoothstep(.045, -.004, d.y));
        c = mix(c, uGround, smoothstep(-.09, -.2, d.y));
        vec3 room = mix(vec3(.30, .305, .31), vec3(.62, .635, .65), smoothstep(-.5, .55, d.y));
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
    uniforms.uDusk.value = l.night;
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
