import * as THREE from "three";


/** Shapes modelled in Blender (art/blender), by name. Loaded once, before the plant is built. */
export interface LibraryMesh {
  finish: string;
  geometry: THREE.BufferGeometry;
}
const parts = new Map<string, LibraryMesh[]>();

export const libraryPart = (name: string) => parts.get(name);

/** Reads the nodes of a loaded file. Each node is one shape; its materials are named after site finishes. */
export function readLibrary(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  for (const node of scene.children) {
    const list: LibraryMesh[] = [];
    node.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const src = m.geometry as THREE.BufferGeometry;
      const geometry = new THREE.BufferGeometry();
      // Plain floats, so these shapes can be merged with the ones drawn in code.
      for (const name of ["position", "normal", "color"] as const) {
        const a = src.attributes[name];
        if (!a) continue;
        const out = new Float32Array(a.count * 3);
        for (let i = 0; i < a.count; i++) out.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
        geometry.setAttribute(name, new THREE.BufferAttribute(out, 3));
      }
      if (src.index) geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(src.index.array), 1));
      geometry.applyMatrix4(m.matrixWorld);
      list.push({ finish: (m.material as THREE.Material).name.split(".")[0], geometry });
      src.dispose();
    });
    parts.set((node.userData.name as string | undefined) ?? node.name, list);
  }
}
