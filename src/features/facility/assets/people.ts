import type { SiteBuilder, SiteColour } from "../engine/finishes";

export type Pose = "stand" | "walk" | "work" | "sit";

/** A person, 1.78 m tall, facing +z. They give the halls their scale. */
export function person(b: SiteBuilder, role: "operator" | "engineer" | "office" = "operator", pose: Pose = "stand") {
  if (pose !== "sit" && b.part(`person.${role}.${pose}`)) return;
  const legs: SiteColour = role === "operator" ? "overall" : "suit";
  const top: SiteColour = role === "office" ? "shirt" : role === "engineer" ? "shirt" : "overall";
  const sit = pose === "sit";
  const y = sit ? -0.38 : 0;
  const stride = pose === "walk" ? 0.24 : 0;
  for (const s of [-1, 1]) {
    const k = s * stride;
    if (sit) {
      b.bar(legs, 0.075, [s * 0.1, 0.52, 0], [s * 0.1, 0.52, 0.42], 8);
      b.bar(legs, 0.06, [s * 0.1, 0.52, 0.42], [s * 0.1, 0.08, 0.44], 8);
      b.box("charcoal", 0.1, 0.08, 0.26, s * 0.1, 0, 0.5);
    } else {
      b.bar(legs, 0.078, [s * 0.1, 0.92, 0], [s * 0.1, 0.48, k * 0.6 + 0.03], 8);
      b.bar(legs, 0.062, [s * 0.1, 0.5, k * 0.6 + 0.03], [s * 0.1, 0.08, k], 8);
      b.box("charcoal", 0.1, 0.09, 0.27, s * 0.1, 0, k + 0.05, { ch: 0.02 });
    }
    const hand: [number, number, number] = pose === "work" || sit ? [s * 0.17, 1.06 + y, 0.42] : [s * 0.27, 0.84, -k * 0.7];
    const elbow: [number, number, number] = pose === "work" || sit ? [s * 0.27, 1.1 + y, 0.1] : [s * 0.27, 1.12, -k * 0.25 - 0.03];
    b.bar(top, 0.05, [s * 0.21, 1.42 + y, 0], elbow, 7);
    b.bar(top, 0.042, elbow, hand, 7);
    b.sphere("skin", 0.045, ...hand);
  }
  // torso, tapered from shoulders to waist
  b.lathe(top, [[0.13, 0.9], [0.155, 0.98], [0.15, 1.1], [0.175, 1.3], [0.17, 1.42], [0.07, 1.5], [0.055, 1.56]].map(([r, h]) => [r, h + y] as [number, number]), 0, 0, 0, 12);
  if (role !== "office") {
    b.lathe("vest", [[0.17, 1.0], [0.172, 1.12], [0.192, 1.3], [0.186, 1.42], [0.11, 1.48]].map(([r, h]) => [r, h + y] as [number, number]), 0, 0, 0, 12);
    b.cyl("white", 0.19, 0.045, 0, 1.14 + y, 0, { seg: 12 });
  }
  b.sphere("skin", 0.1, 0, 1.66 + y, 0.01, 1.18);
  if (role === "office") b.sphere("charcoal", 0.108, 0, 1.69 + y, -0.018, 1.08);
  else {
    b.lathe("helmet", [[0.15, 1.69], [0.135, 1.705], [0.13, 1.75], [0.1, 1.82], [0.0, 1.845]].map(([r, h]) => [r, h + y] as [number, number]), 0, 0, 0, 14);
  }
}
