import { z } from "zod";
import { bookmarkSchema, presentationSchema } from "../store/personal";
import type { Bookmark, Facility, Presentation } from "../types";

/** What travels with a shared presentation: its steps and the views they use, never editing data. */
const payload = z.object({ v: z.literal(1), f: z.string(), p: presentationSchema, views: z.array(bookmarkSchema) });
export interface Shared {
  facility: string;
  presentation: Presentation;
  views: Bookmark[];
}

export type Access = "public" | "private" | "expiring";
/**
 * Where shared presentations are kept. The website ships with links that carry their own
 * content. A server with accounts can implement the other kinds behind the same interface.
 */
export interface ShareProvider {
  supports: Record<Access, boolean>;
  create(facility: Facility, presentation: Presentation, o: { access: Access; until?: Date; allowed?: string[] }): Promise<string>;
  open(address: string): Promise<Shared | null>;
}

const squeeze = async (data: BlobPart, how: "compress" | "expand") =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(how === "compress" ? new CompressionStream("deflate-raw") : new DecompressionStream("deflate-raw"))).arrayBuffer());

export const linkShare: ShareProvider = {
  supports: { public: true, private: false, expiring: false },
  async create(facility, p, { access }) {
    if (access !== "public") throw new Error("This kind of link needs a server.");
    const used = new Set(p.steps.map((s) => s.view));
    const body = JSON.stringify({ v: 1, f: facility.id, p, views: facility.bookmarks.filter((b) => used.has(b.id)) });
    const bytes = await squeeze(body, "compress");
    const text = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `${location.origin}${location.pathname.replace(/editor\/?$/, "")}#show=${text}`;
  },
  async open(address) {
    const text = address.match(/#show=([\w-]+)/)?.[1];
    if (!text || text.length > 200_000) return null;
    try {
      const bytes = Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
      const read = payload.parse(JSON.parse(new TextDecoder().decode(await squeeze(bytes, "expand"))));
      return { facility: read.f, presentation: read.p as Presentation, views: read.views as Bookmark[] };
    } catch {
      return null;
    }
  },
};
