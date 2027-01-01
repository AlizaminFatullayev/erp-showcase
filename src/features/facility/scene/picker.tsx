"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { inspect, selectObject, selectZone, sizes, useFacility, type Selection } from "../store";
import type { Facility, Vec3, Zone } from "../types";
import { site } from "../engine/site-materials";
import { matrixOf } from "./batches";
import { rig, walkTo } from "./rig";
import { open } from "./subject";
import type { World } from "./world";

/** Pointer position in the viewport, for the name that travels with it. */
export const pointer = { x: 0, y: 0, inside: false };

const INSIDE_REACH = 75;

/** Object being moved by hand in the editor. Drawn as a frame until it is let go. */
const drag: { id: string | null; at: [number, number, number]; grip: [number, number] } = { id: null, at: [0, 0, 0], grip: [0, 0] };
/** Called with the new place once an object is let go. Set by the editor. */
export const dropped: { current: ((id: string, at: Vec3) => void) | null } = { current: null };

/**
 * Turns the pointer into a zone, a machine, a part or a point. It asks boxes written from the
 * facility data instead of the drawn geometry, so a large plant costs no more than a small one.
 */
export function Picker({ world, facility }: { world: World; facility: Facility }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const dirty = useRef(false);
  const tool = useRef({ ray: new THREE.Raycaster(), ndc: new THREE.Vector2(), box: new THREE.Box3(), at: new THREE.Vector3(), local: new THREE.Ray(), inv: new THREE.Matrix4() });

  const editing = useFacility((s) => s.editing);

  const machines = useMemo(() => facility.objects.filter((o) => (editing || o.equipment) && !o.hidden).map((o) => ({ o, inv: matrixOf(o).invert() })), [facility, editing]);

  useEffect(() => {
    const el = gl.domElement;
    let down: { x: number; y: number; t: number } | null = null;
    const aim = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      pointer.inside = true;
      tool.current.ndc.set((pointer.x / r.width) * 2 - 1, 1 - (pointer.y / r.height) * 2);
      dirty.current = true;
    };
    const move = (e: PointerEvent) => {
      if (drag.id) {
        aim(e);
        const p = floorPoint(drag.at[1]);
        if (p) [drag.at[0], drag.at[2]] = [Math.round((p.x + drag.grip[0]) * 10) / 10, Math.round((p.z + drag.grip[1]) * 10) / 10];
        return;
      }
      if (e.pointerType === "mouse") aim(e);
    };
    const press = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      rig.pointer = true;
    };
    const floorPoint = (y: number) => {
      const { ray, ndc, at } = tool.current;
      ray.setFromCamera(ndc, camera);
      const t = (y - ray.ray.origin.y) / ray.ray.direction.y;
      return t > 0 ? ray.ray.at(t, at) : null;
    };
    /** In the editor, pressing on the chosen object takes hold of it instead of the camera. */
    const grab = (e: PointerEvent) => {
      const s = useFacility.getState();
      if (!s.editing || s.tool || e.button !== 0 || s.selection?.kind !== "object") return;
      aim(e);
      const { ray, ndc } = tool.current;
      ray.setFromCamera(ndc, camera);
      const o = facility.objects.find((x) => x.id === s.selection!.id);
      if (!o || find(ray)?.id !== o.id) return;
      const p = floorPoint(o.at[1]);
      if (!p) return;
      Object.assign(drag, { id: o.id, at: [...o.at], grip: [o.at[0] - p.x, o.at[2] - p.z] });
      el.setPointerCapture(e.pointerId);
      e.stopImmediatePropagation();
    };
    const release = (e: PointerEvent) => {
      rig.pointer = false;
      if (drag.id) {
        const o = facility.objects.find((x) => x.id === drag.id);
        if (o && e.type === "pointerup" && (o.at[0] !== drag.at[0] || o.at[2] !== drag.at[2])) dropped.current?.(drag.id, [...drag.at]);
        drag.id = null;
        return;
      }
      if (!down || e.button !== 0) return;
      const still = Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 600;
      down = null;
      if (!still) return;
      aim(e);
      click();
    };
    const leave = () => {
      pointer.inside = false;
      rig.pointer = false;
      dirty.current = false;
      useFacility.setState({ hovered: null, hoverPart: null });
    };
    const click = () => {
      const s = useFacility.getState();
      const { ray, ndc } = tool.current;
      ray.setFromCamera(ndc, camera);
      if (s.tool) {
        const p = surface(ray);
        if (p) useFacility.setState({ points: s.tool === "spot" || (s.tool === "distance" && s.points.length >= 2) ? [p] : [...s.points, p] });
        return;
      }
      if (s.inspect) {
        const hit = open.subject?.hit(ray);
        inspect({ part: hit?.id ?? null });
        if (hit || s.inspect.isolated) return;
      }
      const hit = find(ray);
      if (s.nav === "walk") {
        if (hit?.kind === "equipment" && hit.distance < 14) return selectObject(hit.id);
        const t = (camera.position.y - 1.68 - ray.ray.origin.y) / ray.ray.direction.y;
        if (t > 0 && t < 60) walkTo.at = ray.ray.at(t, new THREE.Vector3());
        return;
      }
      if (hit?.kind === "equipment") selectObject(hit.id, !s.editing);
      else if (hit) selectZone(hit.id, !s.editing);
      else if (!s.presenting && !s.inspect) useFacility.setState({ selection: null });
    };
    /** Exact point on whatever is drawn there. Only on a click: it asks every triangle. */
    const surface = (ray: THREE.Raycaster): Vec3 | null => {
      const part = open.subject ? ray.intersectObject(open.subject.group, true)[0] : undefined;
      const hit = [part, ray.intersectObjects(world.root.children.filter((c) => c.visible), true)[0]].filter((h) => !!h).sort((a, b) => a.distance - b.distance)[0];
      return hit ? [hit.point.x, hit.point.y, hit.point.z] : null;
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", grab, { capture: true });
    el.addEventListener("pointercancel", release);
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", grab, { capture: true });
      el.removeEventListener("pointercancel", release);
      el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointerleave", leave);
    };
  });

  function find(ray: THREE.Raycaster): { kind: "zone" | "equipment"; id: string; distance: number } | null {
    const s = useFacility.getState();
    const { box, at, local } = tool.current;
    const r = ray.ray;
    const home = world.hall(r.origin.x, r.origin.z, r.origin.y);
    const roofOpen = (s.section.hidden.includes("roof") || s.section.cut !== null) && !s.section.exploded;
    let best: { kind: "zone" | "equipment"; id: string; distance: number } | null = null;
    if (home || roofOpen) {
      for (const { o, inv } of machines) {
        if (s.section.building && o.building !== s.section.building) continue;
        const z = sizes.get(o.id);
        if (!z || (home && !roofOpen && o.building !== home.id)) continue;
        const [w, h, d] = z.size;
        // Never smaller than a comfortable target.
        box.min.set(z.centre[0] - Math.max(w, 1) / 2, z.centre[1] - Math.max(h, 1) / 2, z.centre[2] - Math.max(d, 1) / 2);
        box.max.set(z.centre[0] + Math.max(w, 1) / 2, z.centre[1] + Math.max(h, 1) / 2, z.centre[2] + Math.max(d, 1) / 2);
        local.copy(r).applyMatrix4(inv);
        if (!local.intersectBox(box, at)) continue;
        const distance = at.distanceTo(local.origin);
        if (distance < (s.editing ? 400 : roofOpen && !home ? 130 : INSIDE_REACH) && (!best || distance < best.distance)) best = { kind: "equipment", id: o.id, distance };
      }
      if (best) return best;
    }
    // Zones: through an open roof by their own volume, otherwise by the spot where the building is hit.
    for (const b of facility.buildings) {
      if (b === home || (s.section.building && b.id !== s.section.building)) continue;
      const low = roofOpen && !b.floors;
      box.min.set(b.box[0], low ? 0 : -1, b.box[1]);
      box.max.set(b.box[2], low ? 2.5 : b.height, b.box[3]);
      if (!r.intersectBox(box, at)) continue;
      const distance = at.distanceTo(r.origin);
      if (best && distance > best.distance) continue;
      const z = zoneAt(facility, b.id, at.x, at.z);
      if (z) best = { kind: "zone", id: z.id, distance };
    }
    if (!best && home) {
      const t = -r.origin.y / r.direction.y;
      if (t > 0) {
        r.at(t, at);
        const z = facility.zones.find((q) => !q.hidden && inside(q, at.x, at.z) && !inside(q, r.origin.x, r.origin.z));
        if (z && world.hall(at.x, at.z) === home) best = { kind: "zone", id: z.id, distance: t };
      }
    }
    return best;
  }

  useFrame(() => {
    const s = useFacility.getState();
    const el = gl.domElement;
    if (!dirty.current || rig.pointer || rig.travelling) return;
    dirty.current = false;
    const { ray, ndc } = tool.current;
    ray.setFromCamera(ndc, camera);
    let hovered: Selection = null, part: string | null = null;
    if (!s.tool) {
      if (s.inspect) part = open.subject?.hit(ray)?.id ?? null;
      if (!part && !s.inspect?.isolated) {
        const hit = find(ray);
        if (hit && !(s.nav === "walk" && hit.distance > 14) && hit.id !== s.inspect?.id) hovered = { kind: hit.kind, id: hit.id };
      }
    }
    if (hovered?.id !== s.hovered?.id || hovered?.kind !== s.hovered?.kind || part !== s.hoverPart) useFacility.setState({ hovered, hoverPart: part });
    const cursor = s.tool ? "crosshair" : hovered || part ? "pointer" : s.nav === "orbit" ? "grab" : "default";
    if (el.style.cursor !== cursor) el.style.cursor = cursor;
  }, -0.4);

  return <Marks scene={scene} facility={facility} />;
}

const inside = (z: Zone, x: number, y: number) => x >= z.area[0] && x <= z.area[2] && y >= z.area[1] && y <= z.area[3];
/** Zone under a point of a building; aisles belong to the closest one. */
export function zoneAt(facility: Facility, building: string, x: number, z: number): Zone | undefined {
  const list = facility.zones.filter((q) => q.building === building && !q.hidden);
  const far = (q: Zone) => Math.hypot(Math.max(q.area[0] - x, 0, x - q.area[2]), Math.max(q.area[1] - z, 0, z - q.area[3]));
  return list.sort((a, b) => far(a) - far(b))[0];
}

/** What the pointer rests on brightens a little. The editor also frames the object being worked on. */
function Marks({ scene, facility }: { scene: THREE.Scene; facility: Facility }) {
  const ref = useRef<THREE.LineSegments | null>(null);
  useEffect(() => {
    const frame = new THREE.LineSegments(corners(), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false }));
    frame.renderOrder = 10;
    frame.visible = false;
    frame.matrixAutoUpdate = false;
    frame.raycast = () => {};
    ref.current = frame;
    scene.add(frame);
    return () => {
      scene.remove(frame);
      frame.geometry.dispose();
      frame.material.dispose();
      site.uHoverOn.value = 0;
    };
  }, [scene]);

  const m = useMemo(() => ({ a: new THREE.Matrix4(), b: new THREE.Matrix4() }), []);
  useFrame((_, dt) => {
    const s = useFacility.getState();
    const k = 1 - Math.exp(-dt * 10);
    const h = s.hovered && !s.presenting && !s.section.exploded && !s.section.floor && s.hovered.id !== s.selection?.id ? s.hovered : null;
    const lit = h ? footprint(facility, h) : null;
    if (lit) {
      site.uHoverBox.value.set(lit[0], lit[1], lit[2], lit[3]);
      site.uHoverTop.value = lit[4];
    }
    site.uHoverOn.value += ((lit ? 1 : 0) - site.uHoverOn.value) * k;
    if (site.uHoverOn.value < 0.004) site.uHoverOn.value = 0;

    const frame = ref.current;
    if (!frame) return;
    const o = s.editing && s.selection && s.selection.kind !== "zone" ? facility.objects.find((q) => q.id === s.selection!.id) : undefined;
    const line = frame.material as THREE.LineBasicMaterial;
    line.opacity += ((o ? 0.95 : 0) - line.opacity) * k;
    frame.visible = line.opacity > 0.02;
    const size = o && sizes.get(o.id);
    if (o && size) {
      m.b.makeScale(size.size[0] + 0.16, size.size[1] + 0.12, size.size[2] + 0.16).setPosition(...size.centre);
      frame.matrix.multiplyMatrices(matrixOf(drag.id === o.id ? { ...o, at: drag.at } : o, m.a), m.b);
      frame.matrixWorldNeedsUpdate = true;
    }
  }, -0.3);
  return null;
}

/** Edges on the ground and top of a zone or an object. */
function footprint(facility: Facility, sel: NonNullable<Selection>): [number, number, number, number, number] | null {
  if (sel.kind === "zone") {
    const z = facility.zones.find((q) => q.id === sel.id);
    const b = facility.buildings.find((q) => q.id === z?.building);
    return z ? [z.area[0] - 1.4, z.area[1] - 1.4, z.area[2] + 1.4, z.area[3] + 1.4, (b?.height ?? z.height) + 3] : null;
  }
  const o = facility.objects.find((q) => q.id === sel.id), size = sizes.get(sel.id);
  if (!o || !size) return null;
  const c = Math.abs(Math.cos(o.ry ?? 0)), n = Math.abs(Math.sin(o.ry ?? 0)), [w, h, d] = size.size;
  const at = new THREE.Vector3(...size.centre).applyMatrix4(matrixOf(o));
  const [x, z] = [(w * c + d * n) / 2 + 0.05, (w * n + d * c) / 2 + 0.05];
  return [at.x - x, at.z - z, at.x + x, at.z + z, o.at[1] + size.centre[1] + h / 2 + 0.05];
}

/** Corner brackets of a unit box. */
function corners() {
  const p: number[] = [];
  const s = 0.16;
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) {
    p.push(x, y, z, x - Math.sign(x) * s, y, z, x, y, z, x, y - Math.sign(y) * s, z, x, y, z, x, y, z - Math.sign(z) * s);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
}
