"use client";

import { useFrame } from "@react-three/fiber";
import { createContext, useContext, useRef, type ReactNode } from "react";
import type { Group } from "three";
import type { Builder } from "@/features/factory/core/builder";
import type { MachineNode, Pose } from "../types";

interface Rig {
  /** Seconds within the cycle and exploded amount, 0 to 1. Read on every drawn frame. */
  read: () => { t: number; explode: number };
  /** Draws one piece. The viewer and the factory use different materials. */
  draw: (node: MachineNode) => ReactNode;
  inner: boolean;
}

export const RigCtx = createContext<Rig | null>(null);

export function MachineNodes({ nodes }: { nodes: MachineNode[] }) {
  const rig = useContext(RigCtx)!;
  return nodes.map((n, i) => (n.inner && !rig.inner && !n.children ? null : <Piece key={i} node={n} rig={rig} />));
}

const zero = [0, 0, 0] as const;

function Piece({ node, rig }: { node: MachineNode; rig: Rig }) {
  const outer = useRef<Group>(null);
  const moving = useRef<Group>(null);
  const [x, y, z] = node.at ?? zero;

  useFrame(() => {
    const { t, explode } = rig.read();
    const o = node.offset ?? zero;
    outer.current!.position.set(x + o[0] * explode, y + o[1] * explode, z + o[2] * explode);
    if (!node.move) return;
    const p = node.move(t);
    const g = moving.current!;
    g.position.set(p.x ?? 0, p.y ?? 0, p.z ?? 0);
    g.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    const s = p.s ?? 1;
    g.visible = s > 0.01;
    g.scale.setScalar(Math.max(0.01, s));
  });

  return (
    <group ref={outer} position={[x, y, z]} rotation={node.rot ? [...node.rot] : [0, 0, 0]}>
      <group ref={moving} userData={{ moving: !!node.move }}>
        {node.build && (rig.inner || !node.inner) && rig.draw(node)}
        {node.children && <MachineNodes nodes={node.children} />}
      </group>
    </group>
  );
}

/** Writes a machine, frozen at one moment, into a builder. For stills and distant copies. */
export function bake(b: Builder, nodes: MachineNode[], t = 0, inner = false) {
  for (const n of nodes) {
    const p: Pose = n.move?.(t) ?? {};
    if (p.s !== undefined && p.s < 0.01) continue;
    b.turn([...(n.at ?? zero)], [...(n.rot ?? zero)], () =>
      b.turn([p.x ?? 0, p.y ?? 0, p.z ?? 0], [p.rx ?? 0, p.ry ?? 0, p.rz ?? 0], () => {
        if (inner || !n.inner) n.build?.(b);
        if (n.children) bake(b, n.children, t, inner);
      }),
    );
  }
}
