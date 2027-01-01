import * as THREE from "three";
import { noiseGlsl, world } from "@/features/factory/core/world";
import type { SiteFinish } from "./finishes";

const MAX_HALLS = 8;

/** Values every surface in the facility reads. One copy, so a change costs nothing per object. */
export const site = {
  uNoise: world.uNoise,
  /** Edges of each hall on the ground: x0, z0, x1, z1. */
  uHallBox: { value: Array.from({ length: MAX_HALLS }, () => new THREE.Vector4()) },
  /** Eaves height, and how closed the roof is, 0 to 1. */
  uHallTop: { value: Array.from({ length: MAX_HALLS }, () => new THREE.Vector2()) },
  /** Strength of the high-bay lamps, and of lit windows seen from outside. */
  uLamps: { value: 1 },
  uNight: { value: 0 },
  uSky: { value: new THREE.Color("#dfe8ee") },
  /** Selected floor area; the rest of the plant steps back by `uFocusOn`. */
  uFocusBox: { value: new THREE.Vector4() },
  uFocusOn: { value: 0 },
  /** Everything except an isolated machine dissolves. */
  uGone: { value: 0 },
  /** Cutting plane through the buildings: normal and distance. */
  uCut: { value: new THREE.Vector4(0, 0, 0, 1) },
};

/** State of one group of surfaces, such as the roof of one hall. */
export interface Scope {
  uFade: { value: number };
  /** How far the group has been moved from its place, so its relief stays put. */
  uLift: { value: THREE.Vector3 };
  /** 1 when the cutting plane applies. */
  uCutOn: { value: number };
  /** 1 for surfaces that stay when a machine is isolated. */
  uStay: { value: number };
}
export const createScope = (o: { cut?: boolean; stay?: boolean } = {}): Scope => ({
  uFade: { value: 0 },
  uLift: { value: new THREE.Vector3() },
  uCutOn: { value: o.cut ? 1 : 0 },
  uStay: { value: o.stay ? 1 : 0 },
});

const shared = /* glsl */ `
  varying vec3 vWPos;
  uniform vec3 uLift;
  uniform float uFade, uCutOn, uStay, uLamps, uNight, uFocusOn, uGone;
  uniform vec4 uFocusBox, uCut;
  uniform vec3 uSky;
  uniform vec4 uHallBox[${MAX_HALLS}];
  uniform vec2 uHallTop[${MAX_HALLS}];
  ${noiseGlsl}
  float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
  float bayer8(vec2 a){ return ((bayer2(.25*a)*.25 + bayer2(.5*a))*.25 + bayer2(a)); }
  /* Line every \`gap\` metres, kept even when thinner than a pixel. */
  float rule(float x, float gap, float w){
    float f = fwidth(x) + 1e-4;
    float d = abs(fract(x / gap - .5) - .5) * gap;
    return smoothstep(w * .5 + f, w * .5, d) * min(1., w / f);
  }
  /* Hall around a point: box in xy/zw, eaves, and roof closed or not. */
  bool hallAt(vec3 p, out vec4 box, out vec2 top){
    for (int i = 0; i < ${MAX_HALLS}; i++) {
      box = uHallBox[i]; top = uHallTop[i];
      if (top.x > 0. && p.x > box.x + .12 && p.x < box.z - .12 && p.z > box.y + .12 && p.z < box.w - .12 && p.y < top.x + .06) return true;
    }
    return false;
  }
  const float ROW = 8.;
  /* Light from the three nearest rows of high-bay lamps, which run along x. */
  float lampLight(vec3 p, vec3 n, vec4 box, float top){
    float y = top - 2.6, e = 0.;
    float k0 = floor((p.z - box.y) / ROW);
    for (float k = -1.; k <= 1.; k++) {
      float z = box.y + (k0 + k + .5) * ROW;
      if (z > box.w) continue;
      vec3 d = vec3(0., y - p.y, z - p.z);
      float r2 = dot(d, d) + 1.;
      e += max(0., dot(n, d)) / r2;
    }
    float up = p.y > y ? .25 : 1.;
    return (e * 3.4 * up + .2) ;
  }
  /* What a polished surface sees of the hall around it. */
  vec3 hallMirror(vec3 p, vec3 r, float rough, vec4 box, vec2 top){
    vec3 c = vec3(.1, .105, .11);
    if (r.y > .02) {
      float t = (top.x - 2.6 - p.y) / r.y;
      vec3 h = p + r * t;
      float soft = .22 + rough * max(t, 0.) * .32;
      float dz = abs(fract((h.z - box.y) / ROW) - .5) * ROW;
      float dx = abs(fract((h.x - box.x) / 6.) - .5) * 6.;
      float strip = smoothstep(soft + .25, 0., dz) * (.3 / (.3 + soft)) * mix(smoothstep(2.1 + soft, 2.1 - soft, dx), .7, clamp(soft / 3., 0., 1.));
      float in_ = step(box.x, h.x) * step(h.x, box.z) * step(box.y, h.z) * step(h.z, box.w);
      c = vec3(.17, .175, .18) + vec3(1., .95, .86) * strip * 13. * in_ * uLamps;
    }
    return c;
  }`;

/** Relief and tone by position, per finish. `wn` is the world normal, `tone` multiplies the colour. */
const relief: Partial<Record<SiteFinish, string>> = {
  floor: /* glsl */ `
    float big = vnoise(sp * .11), mid = vnoise(sp * .9), fine = vnoise(sp * 7.);
    float trail = vnoise(vec3(sp.x * .09, 3., sp.z * 1.4));
    tone *= .84 + .2 * big + .08 * mid + .05 * fine;
    tone *= 1. - .1 * smoothstep(.62, .9, trail);
    float joint = max(rule(sp.x, 6., .012), rule(sp.z, 6., .012));
    tone *= 1. - .45 * joint;
    rough *= .55 + .7 * mid * big + .25 * fine;`,
  tile: /* glsl */ `
    float joint = max(rule(sp.x, .6, .008), rule(sp.z, .6, .008));
    tone *= (.95 + .1 * vnoise(floor(sp * vec3(1.667, 0., 1.667)) * 3.7)) * (1. - .3 * joint);
    rough *= .8 + .3 * vnoise(sp * 3.);`,
  cladding: /* glsl */ `
    if (abs(wn.y) < .5) {
      bool along = abs(wn.z) > abs(wn.x);
      float u = along ? sp.x : sp.z;
      float f = fwidth(u);
      float q = fract(u / .3);
      float slope = smoothstep(.0, .06, q) * smoothstep(.16, .1, q) - smoothstep(.5, .56, q) * smoothstep(.66, .6, q);
      float keep = clamp(1.25 - f / .055, 0., 1.);
      vec3 tang = along ? vec3(1., 0., 0.) : vec3(0., 0., 1.);
      wn = normalize(wn + tang * slope * .9 * keep);
      tone *= 1. - .1 * keep * smoothstep(.55, .6, q);
      tone *= .95 + .07 * vnoise(vec3(floor(u / 6.) * 5.3, 1., 2.));
      tone *= 1. - .35 * rule(u, 6., .03);
      tone *= .93 + .1 * vnoise(vec3(u * .6, sp.y * .12, u * .2));
    }`,
  roofing: /* glsl */ `
    if (wn.y > .5) {
      float q = fract(sp.x / .6); float f = fwidth(sp.x);
      float keep = clamp(1.3 - f / .12, 0., 1.);
      wn = normalize(wn + vec3(1., 0., 0.) * (smoothstep(.0, .03, q) * smoothstep(.09, .06, q) - smoothstep(.09, .12, q) * smoothstep(.18, .15, q)) * .9 * keep);
      tone *= .88 + .14 * vnoise(sp * vec3(.12, 1., .05)) + .08 * vnoise(sp * vec3(.9, 1., .2));
      tone *= 1. - .22 * rule(sp.z, 12., .06);
    }`,
  asphalt: /* glsl */ `
    float big = vnoise(sp * .07), mid = vnoise(sp * .6), fine = vnoise(sp * 9.);
    tone *= .78 + .25 * big + .12 * mid + .12 * fine;
    tone *= 1. - .18 * smoothstep(.55, .8, vnoise(sp * vec3(.35, 1., .35) + 7.)) * mid;
    rough *= .9 + .2 * fine;`,
  grass: /* glsl */ `
    float big = vnoise(sp * .018), mid = vnoise(sp * .16), fine = vnoise(sp * 2.6);
    tone *= .62 + .35 * big + .2 * mid + .22 * fine;
    tint = mix(vec3(1.), vec3(1.16, 1.02, .74), smoothstep(.35, .8, big * .6 + mid * .5));
    // Farmland beyond the fence: parcels of different crops, sown in rows.
    float off = max(abs(sp.x) - 235., abs(sp.z) - 185.);
    if (off > 0.) {
      vec2 q = mat2(.94, -.34, .34, .94) * sp.xz / vec2(210., 130.);
      vec2 id = floor(q), e = abs(fract(q) - .5);
      float h1 = fract(sin(dot(id, vec2(12.7, 78.2))) * 437.5), h2 = fract(h1 * 57.3);
      vec3 crop = h1 < .35 ? vec3(.95, 1.02, .9) : h1 < .6 ? vec3(1.5, 1.22, .86) : h1 < .8 ? vec3(.72, .86, .74) : vec3(1.25, 1.18, .8);
      float rows = .93 + .1 * sin((h2 < .5 ? q.x * 210. : q.y * 130.) * 1.4) * clamp(1.4 - fwidth(sp.x) * 1.1, 0., 1.);
      crop = mix(crop * rows, vec3(.5, .62, .5), smoothstep(.478, .492, max(e.x, e.y)));
      tint = mix(tint, crop, smoothstep(0., 12., off));
    }`,
  foliage: /* glsl */ `
    tone *= .55 + .9 * vnoise(sp * 2.3) * (.6 + .5 * vnoise(sp * 9.));
    tint = mix(vec3(1.), vec3(1.2, 1.05, .7), vnoise(sp * .07));
    wn = normalize(wn + (vec3(vnoise(sp * 5.), vnoise(sp * 5. + 11.), vnoise(sp * 5. + 23.)) - .5) * 1.5);`,
  paint: /* glsl */ `
    tone *= .93 + .12 * vnoise(sp * 1.9);
    rough *= .85 + .3 * vnoise(sp * 4.);`,
  gloss: /* glsl */ `rough *= .8 + .45 * vnoise(sp * vec3(2.1, 5., 2.1));`,
  metal: /* glsl */ `rough *= .75 + .55 * vnoise(sp * vec3(3.1, 9., 3.1)); tone *= .9 + .15 * vnoise(sp * 1.3);`,
  window: /* glsl */ `
    { float cell = vnoise(vec3(floor(sp.x / 3.) * 4.1, floor(sp.y / 2.) * 3.3, floor(sp.z / 3.) * 5.7));
      wn = normalize(wn + (vec3(vnoise(sp * .5), vnoise(sp * .5 + 5.), vnoise(sp * .5 + 9.)) - .5) * .02);
      glow = vec3(1., .78, .5) * uNight * smoothstep(.3, .75, cell) * 1.5; }`,
};

function patch(m: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, finish: SiteFinish, scope: Scope) {
  const lit = m instanceof THREE.MeshStandardMaterial;
  const mirror = finish === "floor" || finish === "tile" || finish === "gloss" || finish === "metal" || finish === "chrome" || finish === "glass" || finish === "window";
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, site, scope);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos; uniform vec3 uLift;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wPos = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wPos = instanceMatrix * wPos;
        #endif
        vWPos = (modelMatrix * wPos).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${shared}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float gone = max(uFade, uGone * (1. - uStay));
        if (gone > 0. && bayer8(gl_FragCoord.xy) < gone * 1.02) discard;
        if (uCutOn > .5 && dot(vWPos, uCut.xyz) > uCut.w) discard;
        vec3 sp = vWPos - uLift;`,
      );
    if (lit) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          vec3 wn = inverseTransformDirection(normal, viewMatrix);
          float tone = 1., rough = 1.; vec3 tint = vec3(1.), glow = vec3(0.);
          ${relief[finish] ?? ""}
          diffuseColor.rgb *= tone * tint;
          roughnessFactor = clamp(roughnessFactor * rough, .04, 1.);
          normal = normalize((viewMatrix * vec4(wn, 0.)).xyz);
          totalEmissiveRadiance += glow;`,
        )
        .replace(
          "#include <lights_fragment_maps>",
          `#include <lights_fragment_maps>
          vec4 hBox; vec2 hTop;
          if (hallAt(sp, hBox, hTop)) {
            // Under a closed roof the sky no longer reaches in and the lamps take over.
            float closed = hTop.y;
            float edge = min(min(sp.x - hBox.x, hBox.z - sp.x), min(sp.z - hBox.y, hBox.w - sp.z));
            float corner = .72 + .28 * smoothstep(0., 2.5, edge);
            float low = .7 + .3 * smoothstep(0., 1.2, sp.y + max(wn.y, 0.) * 1.2);
            vec3 lamp = vec3(1., .95, .87) * lampLight(sp, wn, hBox, hTop.x) * uLamps;
            irradiance = irradiance * mix(.8, .2, closed) * corner * low + lamp * mix(.4, 1.25, closed) * corner * low * 2.35;
            ${mirror ? `vec3 rw = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
            radiance = mix(radiance * .75, hallMirror(sp, rw, material.roughness, hBox, hTop), closed);` : "radiance *= mix(.8, .3, closed);"}
          }`,
        );
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `${finish === "skylight" ? "outgoingLight = uSky * 1.25;" : finish === "lamp" ? "outgoingLight *= .35 + 2.6 * uLamps;" : "outgoingLight *= 1.15;"}
        #include <opaque_fragment>`,
      );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
      if (uFocusOn > 0. && uStay < .5) {
        vec2 q = max(uFocusBox.xy - vWPos.xz, vWPos.xz - uFocusBox.zw);
        float away = smoothstep(-.2, 5., max(q.x, q.y)) * uFocusOn;
        float l = dot(gl_FragColor.rgb, vec3(.3, .6, .1));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(l), gl_FragColor.rgb, .5) * .68, away);
      }`,
    );
  };
  m.customProgramCacheKey = () => `facility-${finish}`;
  return m;
}

export type SiteMaterials = Record<SiteFinish, THREE.Material>;

export function createSiteMaterials(scope: Scope): SiteMaterials {
  const s = (finish: SiteFinish, roughness: number, metalness: number, envMapIntensity = 1, extra: THREE.MeshStandardMaterialParameters = {}) =>
    patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, envMapIntensity, ...extra }), finish, scope);
  const e = (finish: SiteFinish) => patch(new THREE.MeshBasicMaterial({ vertexColors: true }), finish, scope);
  // Made on first use: a roof never needs a laboratory floor.
  const make: Record<SiteFinish, () => THREE.Material> = {
    paint: () => s("paint", 0.72, 0.02),
    gloss: () => s("gloss", 0.4, 0.08, 1.05),
    metal: () => s("metal", 0.42, 0.9, 1.1),
    chrome: () => s("chrome", 0.18, 1, 1.2),
    glass: () => s("glass", 0.06, 0.1, 1.2, { transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }),
    emit: () => e("emit"),
    floor: () => s("floor", 0.36, 0, 1),
    tile: () => s("tile", 0.45, 0),
    cladding: () => s("cladding", 0.46, 0.25),
    roofing: () => s("roofing", 0.5, 0.35),
    asphalt: () => s("asphalt", 0.92, 0),
    grass: () => s("grass", 1, 0, 0.7),
    foliage: () => s("foliage", 0.95, 0, 0.7),
    window: () => s("window", 0.07, 0.55, 1.5),
    skylight: () => e("skylight"),
    lamp: () => e("lamp"),
  };
  const made = {} as SiteMaterials;
  for (const k of Object.keys(make) as SiteFinish[]) {
    let m: THREE.Material | undefined;
    Object.defineProperty(made, k, { enumerable: true, get: () => (m ??= make[k]()) });
    Object.defineProperty(made, `dispose:${k}`, { enumerable: false, value: () => m?.dispose() });
  }
  return made;
}

export const disposeSiteMaterials = (m: SiteMaterials) => {
  for (const k of Object.keys(m)) (m as unknown as Record<string, () => void>)[`dispose:${k}`]();
};
