/** Process capability from raw measurements, the way a buyer would recalculate it. */
export function capability(samples: number[], lower: number, upper: number) {
  const n = samples.length;
  const mean = samples.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
  return { mean, sd, cp: (upper - lower) / (6 * sd), cpk: Math.min(upper - mean, mean - lower) / (3 * sd) };
}

/** Counts per class of equal width between the two limits. */
export function histogram(samples: number[], lower: number, upper: number, classes: number) {
  const width = (upper - lower) / classes;
  const counts = Array.from({ length: classes }, () => 0);
  // half a step of float noise must not move a value into the class below
  samples.forEach((v) => counts[Math.min(classes - 1, Math.max(0, Math.floor((v - lower) / width + 1e-6)))]++);
  return counts.map((count, i) => ({ from: lower + i * width, to: lower + (i + 1) * width, count }));
}
