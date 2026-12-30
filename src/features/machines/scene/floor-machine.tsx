"use client";

import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useContext, useEffect, useMemo, useRef } from "react";
import { factoryClock } from "@/features/factory/core/clock";
import { ZoneCtx, useStage } from "@/features/factory/hooks/use-scope";
import { Geo } from "@/features/factory/objects/geo";
import { useFactoryStore } from "@/store/factory-store";
import type { MachineNode } from "../types";
import { MachineNodes, RigCtx } from "./rig";

const draw = (n: MachineNode) => <Geo build={n.build!} />;

/** A machine at work in the factory: the same model the Tools pages open up. */
export function FloorMachine({ nodes, cycle, phase = 0 }: { nodes: MachineNode[]; cycle: number; phase?: number }) {
  const zone = useContext(ZoneCtx);
  const { reducedMotion } = useStage();
  const invalidate = useThree((s) => s.invalidate);
  const close = useFactoryStore((s) => s.inspecting && s.selected === zone);
  const open = useFactoryStore((s) => s.exploded) && close;
  const amount = useRef(0);

  useEffect(() => {
    const v = { k: amount.current };
    const tween = gsap.to(v, {
      k: open ? 1 : 0,
      duration: reducedMotion ? 0 : 1.2,
      ease: "power3.inOut",
      onUpdate: () => {
        amount.current = v.k;
        invalidate();
      },
    });
    return () => {
      tween.kill();
    };
  }, [open, invalidate, reducedMotion]);

  const rig = useMemo(
    () => ({ read: () => ({ t: (factoryClock.t + phase * cycle) % cycle, explode: amount.current }), draw, inner: close }),
    [phase, cycle, close],
  );
  return (
    <RigCtx value={rig}>
      <MachineNodes nodes={nodes} />
    </RigCtx>
  );
}
