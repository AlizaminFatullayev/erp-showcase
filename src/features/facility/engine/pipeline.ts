import * as THREE from "three";
import { site } from "./site-materials";

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export interface PipelineOptions {
  samples: number;
  ao: boolean;
  bloom: boolean;
  /** Reflections in the hall floors. */
  mirror: boolean;
}

/**
 * Picture finishing in three small passes: contact shade from depth alone (no second
 * drawing of the plant), a soft glow, then haze, tone curve and dither in one.
 */
export class Pipeline {
  readonly options: PipelineOptions;
  private scene: THREE.WebGLRenderTarget;
  private ao?: THREE.WebGLRenderTarget;
  private glow?: THREE.WebGLRenderTarget;
  private mirror?: THREE.WebGLRenderTarget;
  private mirrorMat: THREE.ShaderMaterial;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private stage = new THREE.Scene();
  private eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private aoMat: THREE.ShaderMaterial;
  private glowMat: THREE.ShaderMaterial;
  private outMat: THREE.ShaderMaterial;

  constructor(options: PipelineOptions) {
    this.options = options;
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: options.samples, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    if (options.ao) this.ao = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter });
    if (options.bloom) this.glow = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    if (options.mirror) this.mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter });
    const depth = { tDepth: { value: this.scene.depthTexture }, uInv: { value: new THREE.Matrix4() } };
    const pos = /* glsl */ `
      uniform highp sampler2D tDepth; uniform mat4 uInv;
      vec3 at(vec2 uv){ float d = texture2D(tDepth, uv).r; vec4 p = uInv * vec4(vec3(uv, d) * 2. - 1., 1.); return p.xyz / p.w; }`;
    this.aoMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      uniforms: { ...depth, uPx: { value: new THREE.Vector2() }, uScale: { value: 1 } },
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform vec2 uPx; uniform float uScale; ${pos}
        float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
        float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
        void main(){
          if (texture2D(tDepth, vUv).r >= 1.) { gl_FragColor = vec4(1.); return; }
          vec3 p = at(vUv);
          vec3 l = p - at(vUv - vec2(uPx.x, 0.)), r = at(vUv + vec2(uPx.x, 0.)) - p;
          vec3 b = p - at(vUv - vec2(0., uPx.y)), t = at(vUv + vec2(0., uPx.y)) - p;
          vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
          float dist = -p.z;
          // Wider reach further away, so distant racks and machines still sit on the ground.
          float radius = clamp(1.1 + dist * .012, 1.1, 4.5);
          float px = clamp(radius * uScale / dist, 3., 90.);
          // Sixteen directions in a 4 x 4 tile, which the last pass averages away exactly.
          float spin = bayer4(gl_FragCoord.xy) * 6.2832;
          float sum = 0.;
          for (int i = 0; i < 12; i++) {
            float a = (float(i) + .5) / 12.;
            float ang = a * 15.7 + spin;
            vec3 v = at(vUv + vec2(cos(ang), sin(ang)) * uPx * px * a) - p;
            float vv = dot(v, v), vn = dot(v, n) - .004 * dist * .3 - .015;
            float f = max(radius * radius - vv, 0.) / (radius * radius);
            sum += f * f * max(vn / (sqrt(vv) + .08), 0.);
          }
          float ao = clamp(1. - sum * .21, 0., 1.);
          gl_FragColor = vec4(mix(ao, 1., smoothstep(240., 520., dist)), clamp(dist / 600., 0., 1.), 0., 1.);
        }`,
    });
    // The floor as a dull mirror: follows the reflected ray through the depth of the finished picture.
    this.mirrorMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      uniforms: { ...depth, tScene: { value: this.scene.texture }, uProj: { value: new THREE.Matrix4() }, uWorld: { value: new THREE.Matrix4() }, uView: { value: new THREE.Matrix4() }, uHallBox: site.uHallBox, tFar: site.tFar },
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tScene, tFar; uniform mat4 uProj, uWorld, uView; uniform vec4 uHallBox[8]; ${pos}
        float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
        float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
        void main(){
          gl_FragColor = vec4(0.);
          float d = texture2D(tDepth, vUv).r;
          if (d >= 1.) return;
          vec3 p = at(vUv), w = (uWorld * vec4(p, 1.)).xyz;
          if (abs(w.y - .004) > .012 + .00012 * -p.z || -p.z > 110.) return;
          bool in_ = false;
          for (int i = 0; i < 8; i++) if (w.x > uHallBox[i].x && w.x < uHallBox[i].z && w.z > uHallBox[i].y && w.z < uHallBox[i].w) in_ = true;
          if (!in_) return;
          vec3 eye = normalize(w - uWorld[3].xyz);
          float worn = texture2D(tFar, w.xz / 18.3).g;
          vec2 j = vec2(bayer4(gl_FragCoord.xy), bayer4(gl_FragCoord.yx + vec2(1., 2.))) - .47;
          vec3 n = normalize(vec3(j.x, 11. - 5. * worn, j.y));
          vec3 r = (uView * vec4(reflect(eye, n), 0.)).xyz;
          float f = .06 + .74 * pow(1. - max(dot(-eye, n), 0.), 3.);
          float t = .12, k = 1.22 + .05 * j.x, last = 0.;
          for (int i = 0; i < 26; i++) {
            vec3 q = p + r * t;
            vec4 c = uProj * vec4(q, 1.); vec2 uv = c.xy / c.w * .5 + .5;
            if (q.z > -.1 || uv.x < 0. || uv.x > 1. || uv.y > 1. || uv.y < 0.) break;
            float gap = at(uv).z - q.z;
            if (gap > 0. && gap < .35 + (t - last) * 1.4) {
              // Halve the last step a few times to land on the surface
              float a = last, b = t;
              for (int s = 0; s < 4; s++) { float m = (a + b) * .5; vec3 h = p + r * m; vec4 e = uProj * vec4(h, 1.); if (at(e.xy / e.w * .5 + .5).z > h.z) b = m; else a = m; }
              vec4 e = uProj * vec4(p + r * b, 1.); uv = e.xy / e.w * .5 + .5;
              vec2 edge = smoothstep(vec2(0.), vec2(.08), uv) * smoothstep(vec2(1.), vec2(.92), uv);
              gl_FragColor = vec4(min(texture2D(tScene, uv).rgb, vec3(1.1)), 1.) * f * edge.x * edge.y * (1. - .5 * worn);
              return;
            }
            last = t; t *= k; t += .03;
          }
        }`,
    });
    this.glowMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      uniforms: { tScene: { value: this.scene.texture }, uPx: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tScene; uniform vec2 uPx;
        void main(){
          vec3 c = vec3(0.);
          for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) {
            vec3 s = texture2D(tScene, vUv + vec2(float(x), float(y)) * uPx).rgb;
            float l = max(s.r, max(s.g, s.b));
            c += min(s, vec3(12.)) * smoothstep(1.15, 2.4, l) / (1. + l * .25);
          }
          gl_FragColor = vec4(c * .25, 1.);
        }`,
    });
    this.outMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      uniforms: {
        ...depth,
        tScene: { value: this.scene.texture },
        tAo: { value: this.ao?.texture ?? null },
        tGlow: { value: this.glow?.texture ?? null },
        tMirror: { value: this.mirror?.texture ?? null },
        uPx: { value: new THREE.Vector2() },
        uWorld: { value: new THREE.Matrix4() },
        uHaze: { value: new THREE.Color() },
        uSunCol: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3() },
        uDensity: { value: 0 },
        uExposure: { value: 1 },
        uBlack: { value: 0 },
        uTech: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tScene, tAo, tGlow, tMirror; uniform vec2 uPx; uniform mat4 uWorld;
        uniform vec3 uHaze, uSunCol, uSunDir; uniform float uDensity, uExposure, uBlack, uTech; ${pos}
        vec3 aces(vec3 v){
          v = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * (v / .6);
          vec3 a = v * (v + .0245786) - .000090537, b = v * (.983729 * v + .4329510) + .238081;
          return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.);
        }
        void main(){
          vec3 c = texture2D(tScene, vUv).rgb;
          float d = texture2D(tDepth, vUv).r;
          if (d < 1.) {
            vec3 p = at(vUv);
            float dist = length(p);
            ${
              options.ao
                ? `float here = clamp(-p.z / 600., 0., 1.), sum = 0., w = 0.;
            for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
              vec2 s = texture2D(tAo, vUv + (vec2(float(x), float(y)) + .5) * uPx * 2.).rg;
              float k = exp(-abs(s.g - here) * 1400. / (1. + here * 60.)) + .0001;
              sum += s.r * k; w += k;
            }
            float ao = sum / w;
            c *= mix(vec3(ao), vec3(1.), .12 * (1. - ao));`
                : ""
            }
            ${
              options.mirror
                ? `vec4 mir = vec4(0.);
            for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) mir += texture2D(tMirror, vUv + (vec2(float(x), float(y)) + .5) * uPx * 2.);
            mir /= 16.;
            if (abs((uWorld * vec4(p, 1.)).y) < .05) c = c * (1. - mir.a) + mir.rgb;`
                : ""
            }
            vec3 dir = normalize(mat3(uWorld) * p);
            float fog = 1. - exp(-pow(dist * uDensity, 1.35) - pow(max(dist - 500., 0.) * uDensity * 2.4, 2.));
            vec3 haze = uHaze + uSunCol * pow(max(dot(dir, uSunDir), 0.), 5.) * .3;
            c = mix(c, haze, fog);
          }
          ${options.bloom ? `c += (textureLod(tGlow, vUv, 1.).rgb * .35 + textureLod(tGlow, vUv, 2.5).rgb * .3 + textureLod(tGlow, vUv, 4.).rgb * .2) * .55;` : ""}
          vec2 q = vUv - .5;
          c *= 1. - dot(q, q) * .2;
          c = aces(c * uExposure);
          // Gentle filmic separation: cooler shade, warmer light.
          float l = dot(c, vec3(.3, .6, .1));
          c = mix(vec3(l), c, 1.04) * mix(vec3(.985, 1., 1.02), vec3(1.012, 1., .985), l);
          c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(.41667)) - .055, step(.0031308, c));
          if (uTech > .002) {
            // Edges from depth: a crease or a step between neighbouring surfaces becomes a line.
            vec2 o = uPx * 1.1;
            vec3 p = at(vUv), px = at(vUv + vec2(o.x, 0.)), mx = at(vUv - vec2(o.x, 0.)), py = at(vUv + vec2(0., o.y)), my = at(vUv - vec2(0., o.y));
            float far = -p.z;
            float step_ = (abs(px.z + mx.z - 2. * p.z) + abs(py.z + my.z - 2. * p.z)) / far;
            vec3 n1 = normalize(cross(px - p, py - p)), n2 = normalize(cross(p - mx, p - my));
            float crease = 1. - clamp(dot(n1, n2), 0., 1.);
            float line = d >= 1. ? 0. : clamp(smoothstep(.0015, .012, step_) + smoothstep(.08, .6, crease) * smoothstep(420., 60., far), 0., 1.);
            float tone = dot(c, vec3(.3, .59, .11));
// Ink on white paper with a light wash where the picture is dark.
            vec3 paper = vec3(.975, .975, .965) - vec3(.20, .19, .18) * smoothstep(.75, .1, tone);
            vec3 tech = mix(paper, vec3(.13, .14, .16), line * .78);
            if (d >= 1.) tech = vec3(.975, .975, .965);
            c = mix(c, tech, uTech);
          }
          // Dither only: hides banding in sky and walls.
          float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
          gl_FragColor = vec4(c * (1. - uBlack) + g / 255., 1.);
        }`,
    });
    this.quad.frustumCulled = false;
    this.stage.add(this.quad);
  }

  setLight(haze: THREE.ColorRepresentation, sun: THREE.ColorRepresentation, dir: THREE.Vector3, density: number, exposure: number) {
    const u = this.outMat.uniforms;
    u.uHaze.value.set(haze).multiplyScalar(0.92);
    u.uSunCol.value.set(sun);
    u.uSunDir.value.copy(dir);
    u.uDensity.value = density;
    u.uExposure.value = exposure;
  }
  set density(v: number) {
    this.outMat.uniforms.uDensity.value = v;
  }
  /** Follows the eye from daylight into the halls. */
  set exposure(v: number) {
    this.outMat.uniforms.uExposure.value = v;
  }
  /** 0 to 1: drawing-office view, edges as ink lines on white. */
  set technical(v: number) {
    this.outMat.uniforms.uTech.value = v;
  }
  /** Curtain between two views for visitors who prefer no camera travel. */
  set black(v: number) {
    this.outMat.uniforms.uBlack.value = v;
  }

  setSize(w: number, h: number) {
    this.scene.setSize(w, h);
    const [hw, hh] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    this.ao?.setSize(hw, hh);
    this.mirror?.setSize(hw, hh);
    this.glow?.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    this.aoMat.uniforms.uPx.value.set(1 / hw, 1 / hh);
    this.glowMat.uniforms.uPx.value.set(1 / w, 1 / h);
    this.outMat.uniforms.uPx.value.set(1 / w, 1 / h);
  }

  private pass(gl: THREE.WebGLRenderer, material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = material;
    gl.setRenderTarget(target);
    gl.render(this.stage, this.eye);
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    gl.setRenderTarget(this.scene);
    gl.render(scene, camera);
    const shadows = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    this.aoMat.uniforms.uInv.value.copy(camera.projectionMatrixInverse);
    this.aoMat.uniforms.uScale.value = ((this.ao?.height ?? 1) / 2) * camera.projectionMatrix.elements[5];
    this.outMat.uniforms.uWorld.value.copy(camera.matrixWorld);
    if (this.ao) this.pass(gl, this.aoMat, this.ao);
    if (this.mirror) {
      const u = this.mirrorMat.uniforms;
      u.uProj.value.copy(camera.projectionMatrix);
      u.uWorld.value.copy(camera.matrixWorld);
      u.uView.value.copy(camera.matrixWorldInverse);
      this.pass(gl, this.mirrorMat, this.mirror);
    }
    if (this.glow) this.pass(gl, this.glowMat, this.glow);
    this.pass(gl, this.outMat, null);
    gl.shadowMap.autoUpdate = shadows;
  }

  dispose() {
    this.scene.depthTexture?.dispose();
    for (const t of [this.scene, this.ao, this.glow, this.mirror]) t?.dispose();
    for (const m of [this.aoMat, this.glowMat, this.mirrorMat, this.outMat]) m.dispose();
    this.quad.geometry.dispose();
  }
}
