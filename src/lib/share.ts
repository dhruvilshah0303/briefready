// Share a brief as a link. The brief travels inside the link itself, after the “#”,
// which browsers never send to a server, so nothing is stored or seen by BriefReady.
import { z } from "zod";

export const SharedBriefSchema = z.object({
  v: z.literal(1),
  title: z.string().max(200),
  type: z.string().max(40),
  at: z.string().max(40),
  fields: z
    .array(
      z.object({
        label: z.string().max(80),
        value: z.string().max(2000).nullable(),
        conflict: z.array(z.string().max(500)).max(4).optional(),
        from: z.string().max(40),
      }),
    )
    .max(40),
  checklist: z.array(z.object({ text: z.string().max(300), done: z.boolean() })).max(60),
  questions: z.array(z.string().max(600)).max(20),
});
export type SharedBrief = z.infer<typeof SharedBriefSchema>;

const toB64Url = (bytes: Uint8Array) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Brief → the part of the link after “#”. */
export async function encodeBrief(brief: SharedBrief): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(SharedBriefSchema.parse(brief)));
  return toB64Url(await pipe(json, new CompressionStream("deflate-raw")));
}

/** The part of the link after “#” → brief, or null if the link is broken or was edited. */
export async function decodeBrief(hash: string): Promise<SharedBrief | null> {
  try {
    const raw = hash.replace(/^#/, "");
    if (!raw || raw.length > 60_000) return null;
    const json = new TextDecoder().decode(await pipe(fromB64Url(raw), new DecompressionStream("deflate-raw")));
    const parsed = SharedBriefSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
