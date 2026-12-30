import { site } from "@/content/site";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Path of a file in public/. Links get the base path from Next.js, image sources do not. */
export const asset = (path: string) => `${base}${path}`;

/** Full address of a page or file. site.url already contains the base path. */
export const absoluteUrl = (path: string) => {
  const url = site.url.replace(/\/$/, "") + path;
  // Static hosts serve each page from its own folder.
  const isPage = !path.endsWith("/") && !/\.\w+$/.test(path);
  return process.env.NEXT_PUBLIC_STATIC === "1" && isPage ? `${url}/` : url;
};
