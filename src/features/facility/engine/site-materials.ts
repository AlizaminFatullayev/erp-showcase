import * as THREE from "three";
import { surfaces } from "./surfaces";
import type { SiteFinish } from "./finishes";

const MAX_HALLS = 8;

/** Values every surface in the facility reads. One copy, so a change costs nothing per object. */
export const site = {
  ...surfaces,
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
  /** What the pointer rests on, a little brighter: edges on the ground, top, strength. */
  uHoverBox: { value: new THREE.Vector4() },
  uHoverTop: { value: 0 },
  uHoverOn: { value: 0 },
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
  varying vec3 vWPos, vObj;
  uniform vec3 uLift;
  uniform float uFade, uCutOn, uStay, uLamps, uNight, uFocusOn, uGone, uBaked;
  uniform vec4 uFocusBox, uHoverBox, uCut, uBakeBox;
  uniform float uHoverOn, uHoverTop;
  uniform vec3 uSky, uBakeCells;
  uniform vec4 uHallBox[${MAX_HALLS}];
  uniform vec2 uHallTop[${MAX_HALLS}];
  uniform sampler2D tNear, tFar, tAsphalt, tWear, tTurf, tFloorLight, tYardLight;
  uniform highp sampler3D tAirLight;
  float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
  float bayer8(vec2 a){ return ((bayer2(.25*a)*.25 + bayer2(.5*a))*.25 + bayer2(a)); }
  /* Line every \`gap\` metres, kept even when thinner than a pixel. */
  float rule(float x, float gap, float w){
    float f = fwidth(x) + 1e-4;
    float d = abs(fract(x / gap - .5) - .5) * gap;
    return smoothstep(w * .5 + f, w * .5, d) * min(1., w / f);
  }
  /* A map laid flat on whichever plane the surface faces, in metres. */
  vec4 laid(sampler2D t, vec3 p, vec3 n, float size){
    vec3 a = abs(n), dx = dFdx(p), dy = dFdy(p);
    if (a.y > a.x && a.y > a.z) return textureGrad(t, p.xz / size, dx.xz / size, dy.xz / size);
    if (a.x > a.z) return textureGrad(t, p.zy / size, dx.zy / size, dy.zy / size);
    return textureGrad(t, p.xy / size, dx.xy / size, dy.xy / size);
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
  /* Light from the three nearest rows of high-bay lamps, which run along x. For halls nobody has baked. */
  float lampLight(vec3 p, vec3 n, vec4 box, float top){
    float y = top - 2.6, e = 0.;
    float k0 = floor((p.z - box.y) / ROW);
    for (float k = -1.; k <= 1.; k++) {
      float z = box.y + (k0 + k + .5) * ROW;
      if (z > box.w) continue;
      vec3 d = vec3(0., y - p.y, z - p.z);
      e += max(0., dot(n, d)) / (dot(d, d) + 1.);
    }
    return e * (p.y > y ? .25 : 1.) * 4. + .5;
  }
  /* Light in the air of a hall, path traced in Blender: arriving at a surface that faces n. */
  vec3 airLight(vec3 p, vec3 n, vec4 box, float top){
    if (uBaked < .5 || box.w > uBakeBox.w) return vec3(1., .97, .92) * lampLight(p, n, box, top);
    vec3 q = clamp(p + n * .7, vec3(box.x + 1., .5, box.y + 1.), vec3(box.z - 1., top - 1.2, box.w - 1.));
    vec3 c = (q - vec3(uBakeBox.x, 0., uBakeBox.y)) * .5;
    vec3 uvw = vec3(c.x, clamp(c.y, .5, uBakeCells.y - .5), c.z) / uBakeCells;
    vec3 o;
    for (int i = 0; i < 3; i++) {
      vec4 s = texture(tAirLight, vec3(uvw.x, uvw.z, (float(i) + uvw.y) / 3.));
      o[i] = s.a * s.a * 6. * max(.12, 1. + dot(s.rgb * 2. - 1., n));
    }
    return o;
  }
  vec3 hallLight(vec3 p, vec3 n, vec4 box, vec2 top){
    if (uBaked < .5 || box.w > uBakeBox.w) return vec3(1., .97, .92) * lampLight(p, n, box, top.x);
    if (p.y < .09 && p.y > -.4 && n.y > .7) { vec3 f = texture2D(tFloorLight, (p.xz - uBakeBox.xy) / (uBakeBox.zw - uBakeBox.xy)).rgb; return f * f * 6.; }
    return airLight(p, n, box, top.x);
  }
  /* What a smooth surface sees of the hall: lamp rows and roof above, lit walls at the side, floor below. */
  vec3 hallMirror(vec3 p, vec3 r, float rough, vec4 box, vec2 top){
    vec3 t3 = (mix(vec3(box.x, 0., box.y), vec3(box.z, top.x - 2.6, box.w), step(0., r)) - p) / (abs(r) + 1e-4) * sign(r);
    float t = max(.05, min(t3.y, min(t3.x, t3.z)));
    vec3 h = p + r * t;
    vec3 soft3 = airLight(h - r * min(t * .5, 1.5), -r, box, top.x);
    vec3 c = soft3 * (r.y < 0. ? .42 : .58);
    if (r.y > .02) {
      float tc = (top.x - 2.6 - p.y) / r.y;
      vec3 g = p + r * tc;
      float soft = .12 + rough * max(tc, 0.) * .42;
      float dz = abs(fract((g.z - box.y) / ROW) - .5) * ROW;
      float in_ = step(box.x, g.x) * step(g.x, box.z) * step(box.y, g.z) * step(g.z, box.w) * step(0., tc);
      c += vec3(1., .97, .92) * smoothstep(soft + .15, 0., dz) * (.15 / (.15 + soft)) * 11. * in_ * uLamps;
    }
    return c;
  }`;

/**
 * Surface of each finish, read from the maps in public/textures/facility. `wn` is the world normal,
 * `tone` and `tint` multiply the colour, `rough` the roughness. `sp` is the place on the site, `op` on the object.
 */
const objectWear = (scratch: string, dust: number, rough: [number, number]) => /* glsl */ `
    vec4 w = laid(tWear, op + 3.1, on, 2.4);
    float up = smoothstep(.35, .9, wn.y);
    tone *= 1. - .10 * (w.r - .5) - ${dust.toFixed(2)} * w.b * up;
    ${scratch}
    rough *= ${rough[0].toFixed(2)} + ${rough[1].toFixed(2)} * w.r + .5 * up * w.b;`;
const relief: Partial<Record<SiteFinish, string>> = {
  floor: /* glsl */ `
    if (wn.y > .5) {
      vec4 far = texture2D(tFar, sp.xz / 18.3), far2 = texture2D(tFar, sp.zx / 47. + .37), near = texture2D(tNear, sp.xz / 2.5);
      float away = smoothstep(9., 30., length(vViewPosition));
      wn = normalize(wn + vec3(near.r - .5, 0., near.g - .5) * .34 * (1. - away));
      // Poured in bays, each a shade of its own; sawn joints filled dark.
      vec2 bay = floor(sp.xz / vec2(6., 8.));
      float pour = fract(sin(dot(bay, vec2(12.9898, 78.233))) * 43758.5453);
      tone *= .80 + .30 * far.r + .16 * (far2.r - .5) + .16 * (near.b - .5) + .05 * (pour - .5);
      tone *= 1. - .16 * smoothstep(.25, .7, far.g) - .22 * far2.b * far2.r;
      float joint = max(rule(sp.x, 6., .007), rule(sp.z, 8., .007));
      tone *= 1. - .5 * joint;
      tint = mix(vec3(1.), vec3(1.03, 1., .955), far2.r);
      rough *= .62 + .75 * far.r * far2.r + .55 * far.g + .5 * (near.b - .4) + joint;
    }`,
  tile: /* glsl */ `
    float joint = max(rule(sp.x, .6, .004), rule(sp.z, .6, .004));
    vec4 w = texture2D(tWear, sp.xz / 3.1);
    tone *= (.94 + .07 * fract(sin(dot(floor(sp.xz / .6), vec2(12.9898, 78.233))) * 43758.5)) * (1. - .35 * joint) * (.95 + .1 * w.r);
    rough *= .7 + .6 * w.r;`,
  cladding: /* glsl */ `
    if (abs(wn.y) < .5) {
      bool along = abs(wn.z) > abs(wn.x);
      float u = along ? sp.x : sp.z;
      float f = fwidth(u);
      // Micro-rib on the sheet, panels 1 m wide with a shadow joint.
      float q = fract(u / .1);
      float keep = clamp(1.2 - f / .03, 0., 1.);
      vec3 tang = along ? vec3(1., 0., 0.) : vec3(0., 0., 1.);
      wn = normalize(wn + tang * (smoothstep(.0, .12, q) * smoothstep(.26, .14, q) - smoothstep(.5, .62, q) * smoothstep(.76, .64, q)) * .35 * keep);
      vec4 w = laid(tWear, sp, wn, 7.3), w2 = laid(tWear, sp + 2.7, wn, 31.);
      float panel = fract(sin(floor(u) * 91.7) * 4375.85);
      tone *= .985 + .022 * panel;
      tone *= 1. - .55 * rule(u, 1., .012) * clamp(1.3 - f / .12, 0., 1.);
      tone *= 1. - .05 * (w.r - .4) - .04 * smoothstep(.4, .8, w2.r);
      // Splash and dust along the foot of the wall.
      float foot = smoothstep(1.6, -.6, sp.y) * (sp.y > -2. ? 1. : 0.);
      tone *= 1. - .20 * foot * (.4 + w.b); tint = mix(vec3(1.), vec3(1., .97, .92), foot);
      rough *= .8 + .5 * w.r + .3 * foot;
    }`,
  roofing: /* glsl */ `
    if (wn.y > .5) {
      vec4 w = texture2D(tWear, sp.xz / 9.7), w2 = texture2D(tFar, sp.zx / 61.);
      // Membrane in 1.5 m sheets, welded laps, water marks where it ponds.
      float lap = rule(sp.x, 1.5, .05), cross_ = rule(sp.z + floor(sp.x / 1.5) * 3.7, 11., .05);
      float sheet = fract(sin(floor(sp.x / 1.5) * 47.3) * 9371.7);
      tone *= .95 + .05 * sheet - .10 * max(lap, cross_);
      tone *= 1. - .20 * smoothstep(.45, .85, w2.r) * (.5 + w.b) - .12 * (w.r - .4);
      tint = mix(vec3(1.), vec3(1., .975, .93), w2.r);
      rough *= .9 + .2 * w.r;
    }`,
  asphalt: /* glsl */ `
    {
      vec4 n = texture2D(tAsphalt, sp.xz / 4.), big = texture2D(tFar, sp.xz / 37.), big2 = texture2D(tFar, sp.zx / 113. + .2);
      float away = smoothstep(20., 90., length(vViewPosition));
      wn = normalize(wn + vec3(n.r - .5, 0., n.g - .5) * .8 * (1. - away));
      tone *= .74 + .30 * big.r + .22 * big2.r + .34 * (n.b - .5) * (1. - away * .6);
      tone *= 1. - .22 * smoothstep(.3, .8, big.g) - .25 * big.b * big2.r;
      tint = mix(vec3(1.), vec3(1.03, 1., .95), big2.r);
      rough *= .92 + .15 * n.b;
    }`,
  grass: /* glsl */ `
    {
      vec3 g = texture2D(tTurf, sp.xz / 6.3).rgb, g2 = texture2D(tTurf, sp.zx / 41.).rgb;
      vec4 big = texture2D(tFar, sp.xz / 171.);
      float dist = length(vViewPosition), away = smoothstep(40., 240., dist);
      const vec3 EVEN = vec3(13., 11.5, 22.); // brings the average of the picture close to white
      vec3 near = mix(g * EVEN, vec3(.9, .96, .74), away * .7) * mix(vec3(1.), g2 * EVEN, .5);
      tint = near * mix(vec3(.86, .92, .82), vec3(1.16, 1.06, .86), big.r);
      // Farmland beyond the fence: parcels of different crops, sown in rows, hedges between.
      float off = max(abs(sp.x) - 235., abs(sp.z) - 185.);
      if (off > 0.) {
        vec2 q = mat2(.94, -.34, .34, .94) * sp.xz / vec2(260., 150.);
        q.x += .22 * sin(floor(q.y) * 2.3);
        vec2 id = floor(q), e = abs(fract(q) - .5);
        float h1 = fract(sin(dot(id, vec2(12.7, 78.2))) * 437.5), h2 = fract(h1 * 57.3);
        vec3 crop = h1 < .4 ? vec3(.92, 1., .78) : h1 < .62 ? vec3(1.75, 1.42, .92) : h1 < .8 ? vec3(.66, .8, .6) : vec3(1.5, 1.24, .96);
        float rows = 1. + .12 * sin((h2 < .5 ? q.x * 260. : q.y * 150.) * 1.1) * clamp(1.4 - fwidth(sp.x) * .9, 0., 1.);
        crop *= rows * (.8 + .4 * big.r) * (.9 + .25 * (g2.g * 2.4 - .5));
        float hedge = smoothstep(.486, .492, e.x + (big.b - .5) * .004) + smoothstep(.480, .489, e.y + (big.r - .5) * .01);
        crop = mix(crop, vec3(.30, .40, .27), clamp(hedge, 0., 1.) * step(.25, fract(h1 * 13.) + big.r * .5));
        tint = mix(tint, crop, smoothstep(0., 18., off));
      }
    }`,
  foliage: /* glsl */ `wn *= gl_FrontFacing ? 1. : -1.; tint = mix(vec3(.9, .96, .9), vec3(1.14, 1.04, .82), texture2D(tFar, sp.xz / 73.).r);`,
  concrete: /* glsl */ `
    {
      vec4 a = laid(tFar, sp, wn, 9.1), n = laid(tNear, sp, wn, 2.5), w = laid(tWear, sp, wn, 6.3);
      tone *= .84 + .22 * a.r + .18 * (n.b - .5) - .12 * smoothstep(.4, .8, a.g);
      // Rain streaks below edges on upright faces.
      tone *= 1. - .16 * (1. - abs(wn.y)) * smoothstep(.45, .8, w.r);
      tint = mix(vec3(1.), vec3(1.02, 1., .96), a.r);
      rough *= .9 + .2 * n.b;
      if (wn.y > .5 && sp.y < -.9) {
        // Yard slabs: sealed joints, rubber where lorries swing round, damp patches.
        float joint = max(rule(sp.x, 6., .03), rule(sp.z, 6., .03));
        vec4 big = texture2D(tFar, sp.zx / 61. + .13), t2 = texture2D(tFar, sp.xz / 33.);
        float slab = fract(sin(dot(floor(sp.xz / 6.), vec2(12.9898, 78.233))) * 43758.5453);
        tone *= (1. - .42 * joint) * (.95 + .09 * slab) * (1. - .30 * smoothstep(.3, .75, t2.g) - .16 * big.b);
        rough *= 1. - .2 * big.b;
      }
    }`,
  marking: /* glsl */ `
    {
      vec4 w = laid(tWear, sp, wn, 2.4), n = laid(tNear, sp, wn, 2.5), a = laid(tFar, sp, wn, 18.3);
      tone *= .93 + .1 * (n.b - .5);
      if (wn.y > .5) {
        // Floor paint goes where wheels turn: the slab shows through.
        float worn = smoothstep(.50, .78, w.r * .55 + a.g * .35 + n.b * .35);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .33, .32), worn * .75 + .08);
        rough *= .7 + .6 * w.r;
      }
    }`,
  opal: /* glsl */ `{ vec4 w = laid(tWear, sp, wn, 5.1); tone *= .92 + .12 * w.r; rough *= .8 + .6 * w.r; }`,
  paint: objectWear("tone *= 1. - .10 * w.g;", 0.12, [0.84, 0.3]),
  gloss: objectWear("rough *= 1. + .9 * w.g; tone *= 1. - .05 * w.g * (1. - up);", 0.1, [0.72, 0.5]),
  metal: objectWear("rough *= 1. + .6 * w.g; tone *= .94 + .14 * w.a;", 0.14, [0.66, 0.62]),
  chrome: objectWear("", 0.03, [0.8, 0.5]),
  window: /* glsl */ `
    { // Panes sit a hair out of plane with each other, so each mirrors its own piece of sky.
      vec2 cell = vec2(floor((abs(wn.z) > .5 ? sp.x : sp.z) / 2.), floor(sp.y / 2.));
      float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), h2 = fract(h * 91.7);
      wn = normalize(wn + vec3(h - .5, (h2 - .5) * .6, h2 - .5) * .016);
      glow = vec3(1., .78, .5) * uNight * smoothstep(.3, .75, h) * 1.5; }`,
  glass: /* glsl */ `
    { // Clear head-on, a mirror at a glancing angle, like float glass.
      float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);
      diffuseColor.a = .26 + .6 * fr; }`,
};

function patch(m: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial, finish: SiteFinish, scope: Scope) {
  const lit = m instanceof THREE.MeshStandardMaterial;
  const mirror = finish === "floor" || finish === "tile" || finish === "gloss" || finish === "metal" || finish === "chrome" || finish === "glass" || finish === "window" || finish === "marking";
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, site, scope);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWPos, vObj; uniform vec3 uLift;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wPos = vec4(transformed, 1.);
        vObj = transformed;
        #ifdef USE_INSTANCING
          wPos = instanceMatrix * wPos;
        #endif
        vWPos = (modelMatrix * wPos).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${shared}`)
      // What a section takes away leaves no shadow on the ground in front of it
      .replace("#include <lights_fragment_begin>", () => THREE.ShaderChunk.lights_fragment_begin.replaceAll("&& receiveShadow", "&& receiveShadow && !(uCut.w < 1e5 && dot(vWPos, uCut.xyz) > uCut.w)"))
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float gone = max(uFade, uGone * (1. - uStay));
        if (gone > 0. && bayer8(gl_FragCoord.xy) < gone * 1.02) discard;
        if (uCut.w < 1e5 && dot(vWPos, uCut.xyz) > uCut.w && (uCutOn > .5 || !gl_FrontFacing || vWPos.y > ${["asphalt", "concrete", "grass", "marking"].includes(finish) ? "-.95" : "-3."})) discard;
        vec3 sp = vWPos - uLift, op = vObj, on = normalize(cross(dFdx(vObj), dFdy(vObj)) + 1e-6);`,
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
          ${finish === "window" ? "{ vec4 b0; vec2 t0; if (hallAt(cameraPosition, b0, t0) && t0.y > .5) totalEmissiveRadiance += uSky * 2.1; }" : ""}
          vec4 hBox; vec2 hTop;
          if (!(uCut.w < 1e5 && dot(vWPos, uCut.xyz) > uCut.w) && hallAt(sp, hBox, hTop)) {
            // Under a closed roof the sky no longer reaches in and the light of the hall takes over.
            float closed = hTop.y;
            vec3 in_ = hallLight(sp, wn, hBox, hTop) * mix(.5, 1., closed) * mix(.55, 1., uLamps) * 3.14159;
            irradiance = irradiance * mix(.62, 0., closed) + in_;
            // Sun that comes in through opal roof lights arrives softened.
            reflectedLight.directDiffuse *= mix(1., .55, closed); reflectedLight.directSpecular *= mix(1., .3, closed);
            ${mirror ? `vec3 rw = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
            radiance = mix(radiance * .6, hallMirror(sp, rw, material.roughness, hBox, hTop), closed);` : "radiance = mix(radiance * .5, in_ * .2, closed);"}
          } else if (uBaked > .5 && sp.y < 24. && uCut.w > 1e5) {
            // Shade between buildings and vehicles, as far as the yard map reaches.
            vec2 y = (sp.xz + wn.xz * 1.2 + vec2(200., 140.)) / vec2(400., 280.);
            float open = texture2D(tYardLight, y).r;
            irradiance *= mix(mix(open, 1., .25 + .5 * smoothstep(0., 9., sp.y + 1.15)), 1., smoothstep(.5, .48, max(abs(y.x - .5), abs(y.y - .5))) < .5 ? 1. : 0.);
          }`,
        );
    } else {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `${finish === "skylight" ? "outgoingLight = uSky * 1.9;" : finish === "lamp" ? "outgoingLight *= .5 + 6.5 * uLamps;" : "outgoingLight *= 1.1;"}
        #include <opaque_fragment>`,
      );
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `#include <opaque_fragment>
      if (uHoverOn > 0. && uStay < .5) {
        vec2 q = max(uHoverBox.xy - vWPos.xz, vWPos.xz - uHoverBox.zw);
        gl_FragColor.rgb *= 1. + .3 * uHoverOn * step(max(q.x, q.y), 0.) * step(vWPos.y, uHoverTop);
      }
      ${lit && finish !== "glass" && finish !== "foliage" ? "if (uCut.w < 1e5 && !gl_FrontFacing) gl_FragColor.rgb = vec3(.045, .05, .056);" : ""}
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
    glass: () => s("glass", 0.05, 0.8, 1.15, { transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    emit: () => e("emit"),
    floor: () => s("floor", 0.27, 0, 1),
    tile: () => s("tile", 0.45, 0),
    cladding: () => s("cladding", 0.46, 0.25),
    roofing: () => s("roofing", 0.5, 0.35),
    asphalt: () => s("asphalt", 0.92, 0),
    grass: () => s("grass", 1, 0, 0.7),
    foliage: () => s("foliage", 0.95, 0, 0.7, { side: THREE.DoubleSide }),
    window: () => s("window", 0.06, 0.9, 1.3),
    concrete: () => s("concrete", 0.88, 0),
    marking: () => s("marking", 0.55, 0),
    opal: () => s("opal", 0.3, 0),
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

/** Draws both faces of closed shapes, or only the outer ones. */
export function solidify(m: SiteMaterials, on: boolean) {
  for (const k of Object.keys(m) as SiteFinish[]) {
    if (k === "glass" || k === "foliage") continue;
    m[k].side = on ? THREE.DoubleSide : THREE.FrontSide;
  }
}

export const disposeSiteMaterials = (m: SiteMaterials) => {
  for (const k of Object.keys(m)) (m as unknown as Record<string, () => void>)[`dispose:${k}`]();
};
