/** Set by the interface; called after every frame while something is measured. */
export const measureLine: { current: (() => void) | null } = { current: null };
