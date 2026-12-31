import * as THREE from "three";
import type { Finish } from "@/features/factory/core/palette";

export type Surfaces = Record<Finish, THREE.Material>;

/**
 * Plain materials for the showcase, one per surface finish. Colour comes from the vertices.
 * With `cut`, everything in front of that depth is left out, and the inside of whatever is cut
 * shows as one flat colour, so hollow geometry reads as solid material without a second pass.
 */
export function createSurfaces(cut?: { value: number }): Surfaces {
  const standard = (metalness: number, roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness, roughness, ...extra });
    return cut ? section(m, cut) : m;
  };
  const emit = new THREE.MeshBasicMaterial({ vertexColors: true });
  return {
    paint: standard(0, 0.82),
    gloss: standard(0.05, 0.42),
    metal: standard(0.85, 0.42),
    chrome: standard(1, 0.2),
    glass: standard(0, 0.08, { transparent: true, opacity: 0.24, depthWrite: false }),
    emit: cut ? section(emit, cut) : emit,
  };
}

function section(m: THREE.Material, cut: { value: number }) {
  m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    s.uniforms.uCut = cut;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vDepth;").replace("#include <project_vertex>", "#include <project_vertex>\nvDepth = (modelMatrix * vec4(transformed, 1.)).z;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uCut; varying float vDepth;")
      .replace("#include <clipping_planes_fragment>", "if (vDepth > uCut) discard;")
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\nif (!gl_FrontFacing) gl_FragColor = vec4(.10, .32, .46, 1.);");
  };
  m.customProgramCacheKey = () => "section";
  return m;
}

export const disposeSurfaces = (s: Surfaces) => Object.values(s).forEach((m) => m.dispose());
