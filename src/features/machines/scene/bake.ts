import type { Builder } from "@/features/factory/core/builder";
import type { MachineNode, Pose } from "../types";

const zero = [0, 0, 0] as const;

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
