"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { world } from "../core/world";

/** Objects on this layer exist only in the floor's reflection. */
export const MIRROR_ONLY = 2;

/** Renders the hall from below the floor, once per drawn frame, for polished surfaces to sample. */
function FloorMirror({ height, scale }: { height: number; scale: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const kit = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const camera = new THREE.PerspectiveCamera();
    camera.matrixAutoUpdate = false;
    camera.layers.enable(MIRROR_ONLY);
    return { target, camera, flip: new THREE.Matrix4(), plane: new THREE.Plane(), clip: new THREE.Vector4(), q: new THREE.Vector4() };
  }, []);

  useEffect(() => {
    kit.target.setSize(Math.round(size.width * scale), Math.round(size.height * scale));
  }, [kit, size, scale]);

  useEffect(() => {
    world.uMirrorOn.value = 1;
    return () => {
      world.uMirrorOn.value = 0;
      world.uMirror.value = world.black;
      kit.target.dispose();
    };
  }, [kit]);

  useFrame(({ camera: view }) => {
    const { target, camera, flip, plane, clip, q } = kit;
    const eye = view as THREE.PerspectiveCamera;
    cine()?.pose(eye);
    eye.updateMatrixWorld();
    // Mirror the eye in the floor. The extra x flip keeps triangle winding intact.
    flip.set(1, 0, 0, 0, 0, -1, 0, 2 * height, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.matrixWorld.multiplyMatrices(flip, eye.matrixWorld).multiply(FLIP_X);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camera.matrix.copy(camera.matrixWorld);
    camera.matrixWorldAutoUpdate = false;
    // The x flip has to be undone in the projection as well.
    camera.projectionMatrix.copy(eye.projectionMatrix);
    camera.projectionMatrix.elements[8] *= -1;
    // Everything below the floor is cut off by an oblique near plane.
    plane.set(UP, -(height + 0.015)).applyMatrix4(camera.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = camera.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    world.uMirrorMatrix.value.copy(BIAS).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);

    const shadows = gl.shadowMap.autoUpdate;
    gl.shadowMap.autoUpdate = false;
    world.uMirror.value = world.black;
    world.uMirrorOn.value = 0;
    gl.setRenderTarget(target);
    gl.clear();
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    world.uMirror.value = target.texture;
    world.uMirrorOn.value = 1;
    gl.shadowMap.autoUpdate = shadows;
  }, 0.5);
  return null;
}

/** Set by the studio's cinematic stills renderer (development only). */
const cine = () => (globalThis as { __cine?: { pose: (c: THREE.PerspectiveCamera) => void; draw: () => void } }).__cine;

const UP = new THREE.Vector3(0, 1, 0);
const FLIP_X = new THREE.Matrix4().makeScale(-1, 1, 1);
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

interface EffectsProps {
  /** Height of the reflecting floor. */
  mirror?: number;
  /** Resolution of the reflection relative to the picture; 0 for none. */
  mirrorScale?: number;
  /** Strength of the glow; 0 for none. */
  bloom?: number;
  threshold?: number;
  samples?: number;
}

/** Reflection, bloom and tone mapping for the richer picture on desktop hardware. */
export function RenderEffects({ mirror = 0, mirrorScale = 0.6, bloom = 0.26, threshold = 1.25, samples = 4 }: EffectsProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);

  const composer = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples }));
    c.addPass(new RenderPass(scene, camera));
    if (bloom > 0) c.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), bloom, 0.55, threshold));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, bloom, threshold, samples]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, dpr]);

  useEffect(() => {
    world.uBoost.value = bloom > 0 ? 1.9 : 1;
    return () => {
      world.uBoost.value = 1;
      composer.passes.forEach((p) => p.dispose());
      composer.dispose();
    };
  }, [composer, bloom]);

  // A positive priority hands drawing over from React Three Fiber to the composer.
  useFrame((_, delta) => (cine() ? cine()!.draw() : composer.render(delta)), 1);
  return mirrorScale === 0 ? null : <FloorMirror height={mirror} scale={mirrorScale} />;
}
