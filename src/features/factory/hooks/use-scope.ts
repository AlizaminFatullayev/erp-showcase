"use client";

import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { createContext, useContext, useEffect, useMemo, useRef, type RefObject } from "react";
import type { Group } from "three";
import { useFactoryStore } from "@/store/factory-store";
import { createMaterialSet, createUniforms, disposeMaterialSet, type MaterialSet } from "../core/materials";
import { journeyStops } from "../data/zones";
import type { Quality, ZoneId } from "../types";

interface StageContext {
  quality: Quality;
  reducedMotion: boolean;
  /** Set when the stage shows a single zone rather than the whole plant. */
  only?: ZoneId;
}

export const StageCtx = createContext<StageContext>({ quality: "high", reducedMotion: false });
export const useStage = () => useContext(StageCtx);

export const MaterialsCtx = createContext<MaterialSet | null>(null);
export const useMaterials = () => {
  const set = useContext(MaterialsCtx);
  if (!set) throw new Error("Factory geometry must be rendered inside a zone or part");
  return set;
};

export const ZoneCtx = createContext<ZoneId | null>(null);

type State = ReturnType<typeof useFactoryStore.getState>;

/** The zone everything else gives way to, if any. */
export const activeZone = (s: State): ZoneId | null =>
  s.inspecting ? s.selected : s.phase === "journey" ? journeyStops[s.journeyStep].zone : s.selected;

/** "dim|glow|fade" as a string, so subscribers only re-render when their own look changes. */
function look(s: State, zone: ZoneId | null, part?: string) {
  const active = activeZone(s);
  const mine = zone !== null && zone === active;
  if (s.inspecting) {
    if (!mine) return "0|0|1";
    if (!part) return "0|0|0";
    const dim = s.part && s.part !== part ? 0.62 : 0;
    const glow = part === s.hoveredPart ? 0.8 : part === s.part ? 0.35 : 0;
    return `${dim}|${glow}|0`;
  }
  const hovered = zone !== null && zone === s.hovered;
  const dim = active && !mine ? (hovered ? 0.2 : zone ? 0.68 : 0.45) : 0;
  const glow = hovered ? 0.7 : mine && s.phase !== "journey" ? 0.2 : 0;
  return `${dim}|${glow}|0`;
}

/**
 * Gives a zone or part its own materials and eases them towards the look the shared
 * state asks for. The group stops being drawn once it has fully dissolved.
 */
export function useScope(group: RefObject<Group | null>, zone: ZoneId | null, part?: string) {
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useStage();
  const scope = useMemo(() => {
    const uniforms = createUniforms();
    return { uniforms, materials: createMaterialSet(uniforms) };
  }, []);
  const target = useFactoryStore((s) => look(s, zone, part));
  const first = useRef(true);

  useEffect(() => {
    const [dim, glow, fade] = target.split("|").map(Number);
    const { uDim, uGlow, uFade } = scope.uniforms;
    const v = { dim: uDim.value, glow: uGlow.value, fade: uFade.value };
    const apply = () => {
      uDim.value = v.dim;
      uGlow.value = v.glow;
      uFade.value = v.fade;
      if (group.current) group.current.visible = v.fade < 0.995;
      invalidate();
    };
    const instant = reducedMotion || first.current;
    first.current = false;
    const tween = gsap.to(v, {
      dim,
      glow,
      fade,
      duration: instant ? 0 : fade !== v.fade ? 0.9 : 0.35,
      ease: "power2.out",
      onUpdate: apply,
      onComplete: apply,
    });
    return () => {
      tween.kill();
    };
  }, [target, scope, group, invalidate, reducedMotion]);

  useEffect(() => () => disposeMaterialSet(scope.materials), [scope]);

  return scope.materials;
}
