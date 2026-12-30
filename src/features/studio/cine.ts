/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck -- offline tool that reaches into renderer internals
/** Offline "film camera" for the studio: thin lens, shutter, area lights, haze, bloom and grade. */
import { _roots } from "@react-three/fiber";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { factoryClock, stageMotion } from "@/features/factory/core/clock";
import { world } from "@/features/factory/core/world";
import { machineMotion } from "@/store/machine-store";

const vs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

function beam({ at, to, r0 = 0.4, r1 = 3, color = "#cfe6ff", power = 0.1 }) {
  const a = new THREE.Vector3(...at), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r0, r1, len, 64, 1, true);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color).multiplyScalar(power) }, uNoise: world.uNoise },
    vertexShader: `varying vec3 n, v, p; varying float h; void main(){ vec4 w = modelMatrix*vec4(position,1.); p = w.xyz; vec4 q = viewMatrix*w; v = -q.xyz; n = normalMatrix*normal; h = uv.y; gl_Position = projectionMatrix*q; }`,
    fragmentShader: `uniform vec3 c; uniform mediump sampler3D uNoise; varying vec3 n, v, p; varying float h;
      void main(){ float e = abs(dot(normalize(n), normalize(v)));
        float s = textureLod(uNoise, p*.045, 0.).r*.6 + textureLod(uNoise, p*.11+.3, 0.).r*.4;
        float k = pow(e, 2.2) * pow(h, 1.5) * smoothstep(0., .25, h) * (.45 + 1.1*s) * smoothstep(1., 6., length(v));
        gl_FragColor = vec4(c*k, 1.); }`,
  });
  const o = new THREE.Mesh(g, m);
  o.position.copy(a).add(b).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  o.renderOrder = 8;
  return o;
}

let kept = null;
/** One finished picture as a PNG data URL. */
export async function cineShot(o) {
  const set = openCine(o);
  const url = (await set.frame(o)).toDataURL("image/png");
  set.close();
  return url;
}

/** Dresses and lights the stage once; `frame` then takes pictures of it with any camera, moment and light balance. */
export function openCine(o) {
  const canvas = document.querySelector("canvas");
  const state = _roots.get(canvas).store.getState();
  const { gl, scene } = state;
  state.setFrameloop("never");
  kept?.();
  const { width: W, height: H } = o;
  let samples = o.samples ?? 16;

  // ---- set dressing and light
  const extra = new THREE.Group();
  scene.add(extra);
  const undo = [() => { scene.remove(extra); extra.traverse((x) => { x.geometry?.dispose(); x.shadow?.map?.dispose(); }); }];
  const house = [];
  scene.traverse((l) => {
    if (!l.isLight || l.parent === extra) return;
    const i = l.intensity;
    house.push([l, i]);
    undo.push(() => { l.intensity = i; });
  });
  const env = scene.environmentIntensity;
  const fog0 = scene.fog, bg0 = scene.background, pools0 = world.uPools.value;
  undo.push(() => { scene.environmentIntensity = env; scene.fog = fog0; scene.background = bg0; world.uPools.value = pools0; });
  if (o.fog) scene.fog = new THREE.FogExp2(new THREE.Color(o.fog.color).multiplyScalar(o.fog.power ?? 1), o.fog.density);
  if (o.fog && o.bg !== false) scene.background = scene.fog.color.clone();
  const dark = new THREE.MeshStandardMaterial({ color: "#1c242b", roughness: 0.8 });
  const roof = new THREE.Group();
  if (o.roof) {
    extra.add(roof);
    const add = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark); m.position.set(x, y, z); roof.add(m); };
    add(76, 0.2, 48, 0, 11.6, 1);
    for (let x = -36; x <= 36; x += 6) { add(0.22, 0.3, 46, x, 9.4, 1); add(0.22, 0.3, 46, x, 11.2, 1); for (let z = -20; z < 24; z += 4) { add(0.1, 1.9, 0.1, x, 10.3, z); const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 4.4, 0.09), dark); m.position.set(x, 10.3, z + 2); m.rotation.x = 1.12; roof.add(m); } }
    for (let z = -18; z < 24; z += 7) add(74, 0.22, 0.16, 0, 11.35, z);
    add(76, 12, 0.3, 0, 5.4, 22.6);
    add(0.3, 12, 46, 36.6, 5.4, 0);
  }
  const lamps = [];
  for (const b of o.beams ?? []) {
    extra.add(beam(b));
    if (b.lamp !== false) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry((b.r0 ?? 0.4) * 0.95, (b.r0 ?? 0.4) * 0.95, 0.05, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(b.color ?? "#cfe6ff").multiplyScalar(b.lamp ?? 9) }));
      m.position.set(...b.at); extra.add(m);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, (b.r0 ?? 0.4) * 1.2, 0.42, 32), new THREE.MeshStandardMaterial({ color: "#12181d", roughness: 0.5, metalness: 0.4 }));
      c.position.set(b.at[0], b.at[1] + 0.24, b.at[2]); extra.add(c);
    }
  }
  for (const s of o.spots ?? []) {
    const l = new THREE.SpotLight(s.color ?? "#fff", s.power, s.reach ?? 0, s.angle ?? 0.6, s.soft ?? 0.7, s.decay ?? 2);
    l.position.set(...s.at); l.target.position.set(...s.to);
    if (s.shadow !== false) { l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.3; l.shadow.camera.far = 60; }
    l.userData = { home: l.position.clone(), size: s.size ?? 0.25, power: s.power };
    extra.add(l, l.target); lamps.push(l);
  }
  for (const s of o.points ?? []) { const l = new THREE.PointLight(s.color, s.power, s.reach ?? 0, 2); l.position.set(...s.at); extra.add(l); }

  // ---- buffers
  const type = THREE.HalfFloatType;
  const shot = new THREE.WebGLRenderTarget(W, H, { type, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  const acc = [0, 1].map(() => new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  const quad = new FullScreenQuad();
  // Adds one exposure. With few exposures, each is softened by its share of the circle of confusion so they blend into a smooth blur.
  const sum = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: null }, b: { value: null }, d: { value: shot.depthTexture }, k: { value: 1 }, coc: { value: 0 }, f: { value: 1 }, turn: { value: 0 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, vertexShader: vs,
    fragmentShader: `uniform sampler2D a, b, d; uniform float k, coc, f, turn; uniform vec2 px; varying vec2 vUv;
      float far(vec2 p){ float z = texture2D(d, p).r*2.-1.; return 2.*.1*260./(260.1 - z*259.9); }
      float size(vec2 p){ float z = far(p); return min(abs(z-f)/z*coc, 26.); }
      vec3 at(vec2 p){ return min(max(texture2D(b, p).rgb, 0.), vec3(24.)); }
      void main(){ vec3 c = at(vUv);
        if (coc > 0.) { float z0 = far(vUv), s0 = size(vUv), w = 1.;
          for (int i = 0; i < 14; i++) { float n = float(i)+.5; float q = sqrt(n/14.); float t = n*2.39996+turn;
            float reach = max(s0, 6.)*q; vec2 p = vUv+vec2(cos(t), sin(t))*reach*px;
            float s = size(p); if (far(p) > z0) s = min(s, s0);
            float m = smoothstep(reach-1., reach+.5, s); c += at(p)*m; w += m; }
          c /= w; }
        gl_FragColor = vec4(texture2D(a, vUv).rgb + c*k, 1.); }` });

  const hidden = [];
  if (o.hide) scene.traverse((x) => { if (x.isMesh && o.hide(x)) hidden.push(x); });
  undo.push(() => hidden.forEach((x) => (x.visible = true)));
  stageMotion.hero = 0; stageMotion.roof = o.liftRoof ? 1 : 0;
  hidden.forEach((x) => (x.visible = false));

  async function expose(p) {
    samples = p.samples ?? samples;
    house.forEach(([l, i]) => (l.intensity = i * (l.isHemisphereLight ? (p.hemi ?? 0.5) : (p.sun ?? 0.4))));
    scene.environmentIntensity = env * (p.env ?? 0.7);
    world.uPools.value = p.pools ?? pools0;
    if (o.fog && p.fog) {
      scene.fog.density = p.fog.density;
      scene.fog.color.set(p.fog.color).multiplyScalar(p.fog.power ?? 1);
      if (o.bg !== false) scene.background.copy(scene.fog.color);
    }
    lamps.forEach((l, k) => { const w = p.spotWeights?.[k] ?? 1; l.visible = w > 0.002; l.intensity = l.userData.power * w; });
    const cover = p.cover ?? 1;
    roof.visible = cover > 0.002;
    if (dark.transparent !== cover < 1) { dark.transparent = cover < 1; dark.needsUpdate = true; }
    dark.opacity = cover;

    const eye = new THREE.Vector3(...p.eye), at = new THREE.Vector3(...p.at);
    const look = new THREE.Matrix4().lookAt(eye, at, new THREE.Vector3(Math.sin(p.roll ?? 0), Math.cos(p.roll ?? 0), 0));
    const f = p.focusAt ?? (p.focus ? new THREE.Vector3(...p.focus) : at).clone().sub(eye).dot(at.clone().sub(eye).normalize());
    const right = new THREE.Vector3().setFromMatrixColumn(look, 0), up = new THREE.Vector3().setFromMatrixColumn(look, 1);
    let i = 0, flip = 0;
    sum.uniforms.k.value = 1 / samples;
    sum.uniforms.f.value = f;
    sum.uniforms.coc.value = o.fill ? ((p.lens ?? 0) / f) * (H / 2 / Math.tan(THREE.MathUtils.degToRad(p.fov / 2))) / Math.sqrt(samples) * 1.25 : 0;
    gl.setRenderTarget(acc[0]); gl.setClearColor(0, 1); gl.clear();
    globalThis.__cine = {
      pose(c) {
        const r = Math.sqrt(halton(i + 1, 2)) * (p.lens ?? 0), t = halton(i + 1, 3) * 6.28318;
        const dx = r * Math.cos(t), dy = r * Math.sin(t);
        c.clearViewOffset();
        c.fov = p.fov; c.aspect = W / H; c.near = 0.1; c.far = 260;
        c.updateProjectionMatrix();
        const e = c.projectionMatrix.elements;
        e[8] += (-e[0] * dx) / f + ((halton(i + 1, 5) - 0.5) * 2) / W + (p.shift?.[0] ?? 0);
        e[9] += (-e[5] * dy) / f + ((halton(i + 1, 7) - 0.5) * 2) / H + (p.shift?.[1] ?? 0);
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
        c.position.copy(eye).addScaledVector(right, dx).addScaledVector(up, dy);
        c.quaternion.setFromRotationMatrix(look);
        c.updateMatrixWorld();
      },
      draw() {
        world.uMirrorOn.value = p.mirror ?? 1.2;
        gl.setRenderTarget(shot); gl.clear(); gl.render(scene, state.camera);
        sum.uniforms.a.value = acc[flip].texture; sum.uniforms.b.value = shot.texture; sum.uniforms.turn.value = i * 1.7;
        quad.material = sum; gl.setRenderTarget(acc[1 - flip]); quad.render(gl);
        flip = 1 - flip; gl.setRenderTarget(null);
      },
    };
    for (; i < samples; i++) {
      // stills redraw soft shadows for every exposure, film keeps one set per frame
      gl.shadowMap.autoUpdate = !o.fill || i === 0;
      const t = (p.time ?? 0) + (p.shutter ?? 0) * (i / samples);
      factoryClock.t = t; machineMotion.t = t;
      if (!o.fill) lamps.forEach((l, k) => { const s = l.userData.size; l.position.copy(l.userData.home).add(new THREE.Vector3(halton(i + 1 + k, 3) - 0.5, halton(i + 1 + k, 5) - 0.5, halton(i + 1 + k, 7) - 0.5).multiplyScalar(2 * s)); });
      state.advance(performance.now() + i * 16, true);
      gl.getContext().finish();
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0));
    }
    delete globalThis.__cine;
    return acc[flip].texture;
  }

  // ---- lab
  const neg = new THREE.WebGLRenderTarget(W, H, { type, depthBuffer: false });
  const copy = new THREE.ShaderMaterial({ depthTest: false, uniforms: { a: { value: null } }, vertexShader: vs, fragmentShader: `uniform sampler2D a; varying vec2 vUv; void main(){ gl_FragColor = texture2D(a, vUv); }` });
  const s = Math.max(W, H);
  const b = o.bloom ?? {};
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), b.strength ?? 0.4, b.radius ?? 0.8, b.threshold ?? 1.1);
  bloom.setSize(W, H);
  const g = { lift: [0.0, 0.004, 0.012], shadow: "#1d4a66", high: "#ffd9ad", split: 0.22, sat: 1.05, contrast: 1.08, vig: 0.42, grain: 0.022, ca: 0.0009, streak: 0.0, exposure: 1.1, ...o.grade };
  const col = (h) => { const c = new THREE.Color(h); const m = (c.r + c.g + c.b) / 3; return new THREE.Vector3(c.r / m, c.g / m, c.b / m); };
  const grade = new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, vertexShader: vs,
    uniforms: { a: { value: neg.texture }, res: { value: new THREE.Vector2(W, H) }, ex: { value: g.exposure }, sh: { value: col(g.shadow) }, hi: { value: col(g.high) }, split: { value: g.split }, sat: { value: g.sat }, con: { value: g.contrast }, vig: { value: g.vig }, gr: { value: g.grain }, ca: { value: g.ca }, st: { value: g.streak }, lift: { value: new THREE.Vector3(...g.lift) }, px: { value: s / 1920 }, seed: { value: 0 } },
    fragmentShader: `uniform sampler2D a; uniform vec2 res; uniform vec3 sh, hi, lift; uniform float ex, split, sat, con, vig, gr, ca, st, px, seed; varying vec2 vUv;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      vec3 film(vec3 x){ // ACES fit, Hill
        x = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;
        x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
        return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
      void main(){
        vec2 d = vUv-.5; float r2 = dot(d*vec2(res.x/res.y,1.)/max(res.x/res.y,1.), d*vec2(res.x/res.y,1.)/max(res.x/res.y,1.));
        vec3 c = vec3(texture2D(a, vUv+d*ca).r, texture2D(a, vUv).g, texture2D(a, vUv-d*ca).b);
        if (st > 0.) { vec3 s = vec3(0.); for (int i=-40;i<=40;i++){ float k = float(i); vec3 q = texture2D(a, vUv+vec2(k*.0045*(res.y/res.x),0.)).rgb; s += max(q-3.,0.)*exp(-abs(k)*.09); } c += s*st*vec3(.35,.7,1.)*.02; }
        c *= ex * mix(1., smoothstep(.62, .02, r2), vig);
        c = film(c);
        c = pow(c, vec3(1./2.2));
        float l = dot(c, vec3(.3,.59,.11));
        c = mix(c, c*mix(sh, hi, smoothstep(.08,.75,l)), split);
        c = mix(vec3(dot(c, vec3(.3,.59,.11))), c, sat);
        c = mix(c, c*c*(3.-2.*c), (con-1.)*2.);
        c = c*(1.-lift)+lift;
        vec2 g = vUv*res/px + seed*vec2(37.7, 91.3); float n = vn(g*.9)+vn(g*.55+7.)-1.; c += n*gr*(1.-.6*l);
        gl_FragColor = vec4(c + (h(gl_FragCoord.xy)-.5)/255., 1.);
      }` });
  const out = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false });
  const px = new Uint8Array(W * H * 4);
  const c2 = document.createElement("canvas"); c2.width = W; c2.height = H;
  const img = new ImageData(W, H);
  return {
    async frame(p) {
      copy.uniforms.a.value = await expose(p);
      quad.material = copy; gl.setRenderTarget(neg); quad.render(gl);
      bloom.strength = p.bloom?.strength ?? 0.4;
      bloom.render(gl, null, neg, 0, false);
      grade.uniforms.ex.value = p.grade?.exposure ?? g.exposure;
      grade.uniforms.seed.value = p.seed ?? 0;
      quad.material = grade; gl.setRenderTarget(out); quad.render(gl);
      gl.readRenderTargetPixels(out, 0, 0, W, H, px);
      gl.setRenderTarget(null);
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      for (let k = 3; k < img.data.length; k += 4) img.data[k] = 255;
      c2.getContext("2d").putImageData(img, 0, 0);
      return c2;
    },
    close() {
      [shot, ...acc, neg, out].forEach((t) => t.dispose());
      bloom.dispose(); [sum, copy, grade].forEach((m) => m.dispose());
      kept = () => { undo.forEach((u) => u()); kept = null; };
    },
  };
}
