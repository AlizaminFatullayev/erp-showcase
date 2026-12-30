import type { NextConfig } from "next";

/** `npm run build:static` writes plain files to out/ for hosts without a server, such as GitHub Pages. */
const isStatic = process.env.NEXT_PUBLIC_STATIC === "1";
const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  // *.server.ts routes need a running server, *.dev.tsx pages exist only during development.
  pageExtensions: ["tsx", "ts", ...(isStatic ? [] : ["server.ts"]), ...(isDev ? ["dev.tsx"] : [])],
  ...(isStatic ? { output: "export", trailingSlash: true, images: { unoptimized: true } } : {}),
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
