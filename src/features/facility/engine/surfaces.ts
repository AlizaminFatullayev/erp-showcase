import * as THREE from "three";
import { asset } from "@/lib/utils/paths";

const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);
  t.needsUpdate = true;
  return t as THREE.Texture;
};
const blank3 = () => {
  const t = new THREE.Data3DTexture(new Uint8Array([128, 128, 128, 90]), 1, 1, 1);
  t.needsUpdate = true;
  return t;
};

/** Maps every surface of the facility reads, plus the light baked for it. Neutral until loaded. */
export const surfaces = {
  tNear: { value: blank() },
  tFar: { value: blank() },
  tAsphalt: { value: blank() },
  tWear: { value: blank() },
  tTurf: { value: blank() },
  tSky: { value: blank() },
  /** Light on the hall floors, seen from above, and open sky over the yard. */
  tFloorLight: { value: blank() },
  tYardLight: { value: blank() },
  /** Light in the air of the halls: three stacked blocks for red, green and blue. */
  tAirLight: { value: blank3() },
  uBaked: { value: 0 },
  /** West, north, east and south edges of the baked light, and its number of 2 m cells. */
  uBakeBox: { value: new THREE.Vector4(0, 0, 1, 1) },
  uBakeCells: { value: new THREE.Vector3(1, 1, 1) },
};

interface LightInfo {
  box: [number, number, number, number];
  cells: [number, number, number];
}

const loader = new THREE.TextureLoader();
async function map(slot: { value: THREE.Texture }, file: string, o: { srgb?: boolean; repeat?: boolean; aniso?: number } = {}) {
  const t = await loader.loadAsync(asset(file));
  if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (o.srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = o.aniso ?? 8;
  slot.value.dispose();
  slot.value = t;
}

let maps: Promise<unknown> | null = null;
/** Loads the surface maps once. Shared by every facility. */
export const loadSurfaces = () =>
  (maps ??= Promise.all([
    map(surfaces.tNear, "/textures/facility/concrete-near.webp"),
    map(surfaces.tFar, "/textures/facility/concrete-far.webp"),
    map(surfaces.tAsphalt, "/textures/facility/asphalt.webp"),
    map(surfaces.tWear, "/textures/facility/wear.webp"),
    map(surfaces.tTurf, "/textures/facility/turf.webp", { srgb: true }),
    map(surfaces.tSky, "/textures/facility/sky.webp", { aniso: 1 }).then(() => {
      const t = surfaces.tSky.value;
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.flipY = true;
    }),
  ]).catch((e: unknown) => {
    maps = null;
    throw e;
  }));

/** Loads the light baked for one facility (art/blender/light.py). Without it the halls are lit by formula. */
export async function loadLight(folder: string | undefined) {
  surfaces.uBaked.value = 0;
  if (!folder) return;
  const info = (await (await fetch(asset(`${folder}/light.json`))).json()) as LightInfo;
  const raw = await fetch(asset(`${folder}/air.bin`));
  const [w, h, d] = info.cells;
  const data = new Uint8Array(await raw.arrayBuffer());
  const t = new THREE.Data3DTexture(data, w, d, h * 3);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  await Promise.all([map(surfaces.tFloorLight, `${folder}/floor.webp`, { repeat: false }), map(surfaces.tYardLight, `${folder}/yard.webp`, { repeat: false })]);
  for (const s of [surfaces.tFloorLight, surfaces.tYardLight]) {
    s.value.flipY = false;
    s.value.needsUpdate = true;
  }
  surfaces.tAirLight.value.dispose();
  surfaces.tAirLight.value = t;
  surfaces.uBakeBox.value.set(...info.box);
  surfaces.uBakeCells.value.set(w, h, d);
  surfaces.uBaked.value = 1;
}
