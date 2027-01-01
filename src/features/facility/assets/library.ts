import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { readLibrary } from "@/features/factory/core/library";
import { asset } from "@/lib/utils/paths";

let once: Promise<void> | null = null;
/** Machines, vehicles, people and trees modelled in Blender (art/blender). Fetched once per visit. */
export const loadLibrary = () =>
  (once ??= new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(asset("/models/facility/plant.glb"))
    .then((g) => readLibrary(g.scene))
    .catch((e: unknown) => {
      once = null;
      throw e;
    }));
