import { useEffect, useState } from "react";
import type { Group } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { asset } from "@/lib/utils/paths";

const files = new Map<string, Promise<Group>>();

/** Loads a model once per visit. The decoder is part of this site's own code; nothing comes from a CDN. */
export function loadModel(url: string, onProgress?: (done: number) => void): Promise<Group> {
  let file = files.get(url);
  if (!file) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    file = loader.loadAsync(asset(url), (e) => e.total > 0 && onProgress?.(Math.min(1, e.loaded / e.total))).then((g) => g.scene);
    // A failed download may be tried again.
    file.catch(() => files.delete(url));
    files.set(url, file);
  }
  return file;
}

/** Loads several models side by side and hands over each one as it arrives. */
export function useModels(urls: string[], onError?: () => void) {
  const [models, setModels] = useState<Record<string, Group>>({});
  const key = urls.join("|");
  useEffect(() => {
    let gone = false;
    key.split("|").forEach((url) => loadModel(url).then((g) => !gone && setModels((m) => ({ ...m, [url]: g })), () => !gone && onError?.()));
    return () => {
      gone = true;
    };
  }, [key, onError]);
  return models;
}
