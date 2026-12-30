import * as THREE from "three";

/**
 * What polished metal sees: a dark hall with rows of cool tubes, one warm bay and a
 * tall window. Rendered once into a reflection map, so there is nothing to download.
 */
export function hallEnvironment(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene();
  const geometry = new THREE.BoxGeometry();
  const owned: THREE.Material[] = [];
  const panel = (hex: string, power: number, size: [number, number, number], at: [number, number, number], side: THREE.Side = THREE.FrontSide) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), side });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    owned.push(material);
    scene.add(mesh);
  };
  panel("#4d6170", 0.42, [40, 16, 40], [0, 5, 0], THREE.BackSide);
  panel("#3a4650", 0.8, [39, 0.2, 39], [0, -2.8, 0]);
  for (const x of [-13, -7.5, -2, 3.5, 9]) panel("#dcecff", 13, [0.75, 0.15, 24], [x, 11.6, -2]);
  panel("#cfe4ff", 5.5, [0.2, 6.5, 13], [-19, 5, -3]);
  panel("#ffb066", 7, [6, 2.6, 0.2], [11, 4.5, 19]);
  panel("#9fd4ff", 3, [9, 1.6, 0.2], [-6, 7, -19]);
  for (const x of [-16, -8, 8, 16]) panel("#0b1015", 1, [0.8, 15, 0.8], [x, 5, -17]);

  const pmrem = new THREE.PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.015);
  pmrem.dispose();
  geometry.dispose();
  owned.forEach((m) => m.dispose());
  return target;
}
