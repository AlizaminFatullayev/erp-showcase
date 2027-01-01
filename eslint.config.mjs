import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Tooling written by the AvenoxBeyin installer.
    ".*/**",
  ]),
  {
    // Three.js objects are changed in place by design: the camera, its controls and the scene
    // are owned by the render loop, not by React state.
    files: ["src/features/factory/camera/**", "src/features/factory/scenes/**", "src/features/factory/components/frame-loop.tsx", "src/features/machines/scene/**", "src/features/showcase/scene/**", "src/features/facility/scene/**"],
    rules: { "react-hooks/immutability": "off" },
  },
]);

export default eslintConfig;
