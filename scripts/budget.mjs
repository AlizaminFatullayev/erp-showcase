/** Limits for everything in public/models and public/cad. The build on GitHub stops when a file exceeds them. */
export const budgets = [
  { match: /\.plant\.glb$/, bytes: 250_000, triangles: 25_000 },
  // A machine from CAD, with every screw. Loaded only when it is opened.
  { match: /^cad\//, bytes: 3_000_000, triangles: 250_000 },
  { match: /\.glb$/, bytes: 1_500_000, triangles: 200_000 },
];
/** GitHub refuses larger files, and Pages sites must stay below one gigabyte. */
export const largestFile = 100 * 1024 * 1024;
export const largestSite = 1024 * 1024 * 1024;
export const largestTexture = 2048;
