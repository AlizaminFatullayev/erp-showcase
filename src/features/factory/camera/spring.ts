/** A set of numbers that chase a goal. */
export type Pose<K extends string> = Record<K, number>;

/**
 * Two critically damped springs in a row. The first softens the start, the second
 * the arrival, and because both keep their speed, a new goal halfway through bends
 * the movement instead of restarting it. Results do not depend on the frame rate.
 */
export class PoseSpring<K extends string> {
  readonly now: Pose<K>;
  private lead: Pose<K>;
  private speed: Pose<K>;
  private leadSpeed: Pose<K>;
  private keys: K[];

  constructor(start: Pose<K>) {
    this.keys = Object.keys(start) as K[];
    this.now = { ...start };
    this.lead = { ...start };
    this.speed = this.zero();
    this.leadSpeed = this.zero();
  }

  private zero() {
    return Object.fromEntries(this.keys.map((k) => [k, 0])) as Pose<K>;
  }

  /** Continue from a pose the visitor has set by hand. */
  place(pose: Partial<Pose<K>>) {
    for (const k of this.keys) {
      if (pose[k] === undefined) continue;
      this.now[k] = this.lead[k] = pose[k]!;
      this.speed[k] = this.leadSpeed[k] = 0;
    }
  }

  /** Moves towards the goal for `dt` seconds. True once it has arrived. */
  step(goal: Pose<K>, time: number, dt: number) {
    const w = 2 / time;
    const e = Math.exp(-w * dt);
    let still = true;
    for (const k of this.keys) {
      let d = this.lead[k] - goal[k];
      let t = (this.leadSpeed[k] + w * d) * dt;
      this.leadSpeed[k] = (this.leadSpeed[k] - w * t) * e;
      this.lead[k] = goal[k] + (d + t) * e;

      d = this.now[k] - this.lead[k];
      t = (this.speed[k] + w * d) * dt;
      this.speed[k] = (this.speed[k] - w * t) * e;
      this.now[k] = this.lead[k] + (d + t) * e;

      if (Math.abs(this.now[k] - goal[k]) > 4e-4 || Math.abs(this.speed[k]) > 1e-3) still = false;
    }
    if (still) this.place(goal);
    return still;
  }
}
