import { existsSync, readFileSync } from "node:fs";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { readLibrary } from "@/features/factory/core/library";

/** Build scripts only: the same library, read from disk. */
export async function readLibraryFile(file: string) {
  if (!existsSync(file)) return;
  const raw = readFileSync(file);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  readLibrary((await loader.parseAsync(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer, "")).scene);
}
