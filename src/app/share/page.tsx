"use client";

// A brief someone shared. Everything shown here comes from the link itself (after “#”);
// the browser never sends that part to a server, so BriefReady stores and sees nothing.
import Link from "next/link";
import { useEffect, useState } from "react";
import { decodeBrief, type SharedBrief } from "@/lib/share";

export default function SharedBriefPage() {
  const [brief, setBrief] = useState<SharedBrief | null | undefined>(undefined);
  useEffect(() => {
    const read = () => decodeBrief(window.location.hash).then(setBrief);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (brief === undefined) return <main className="mx-auto max-w-3xl px-4 py-16 text-muted">Opening the brief…</main>;
  if (brief === null)
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-teal">This link doesn’t hold a brief</h1>
        <p className="mt-3 text-ink-2">It may have been cut short when it was copied. Ask for the link again, or make your own brief.</p>
        <Link href="/" className="mt-6 inline-block rounded-lg bg-teal px-4 py-2 font-semibold text-white">
          Open BriefReady
        </Link>
      </main>
    );

  const open = brief.fields.filter((f) => !f.value).length;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <p className="text-xs font-bold uppercase tracking-widest text-teal">Shared project brief · read-only</p>
      <h1 className="mt-1 font-serif text-3xl font-bold text-ink">{brief.title}</h1>
      <p className="mt-1 text-sm text-muted">
        {brief.type} · made with BriefReady on {brief.at} · {open ? `${open} point${open > 1 ? "s" : ""} still to be confirmed` : "everything confirmed"}
      </p>
      <p className="mt-3 rounded-lg bg-teal px-3 py-2 text-sm text-white">
        Every filled line comes from the client’s own words, or says who added it. “To be confirmed” means nobody has decided yet.
      </p>

      <div className="mt-5 overflow-hidden rounded-lg border border-line bg-white">
        <table className="w-full text-sm">
          <tbody>
            {brief.fields.map((f) => (
              <tr key={f.label} className="border-b border-line last:border-0">
                <th scope="row" className="w-36 bg-soft px-3 py-2 text-left align-top font-semibold">
                  {f.label}
                </th>
                <td className="px-3 py-2">
                  {f.value ? (
                    <>
                      <span>{f.value}</span> <span className="text-[11px] text-muted">{f.from}</span>
                    </>
                  ) : f.conflict?.length ? (
                    <span className="font-semibold text-orange">⚠ Conflict: {f.conflict.join(" or ")}</span>
                  ) : (
                    <span className="rounded bg-bad-bg px-1.5 py-0.5 text-xs font-bold text-bad">To be confirmed</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {brief.checklist.length > 0 && (
        <section aria-label="Deliverables checklist" className="mt-5">
          <h2 className="mb-2 font-serif text-lg font-semibold text-teal">Deliverables checklist</h2>
          <ul className="space-y-1 text-sm">
            {brief.checklist.map((c, n) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a read-only list; two lines can have the same text
              <li key={`${c.text}-${n}`}>
                {c.done ? "☑" : "☐"} {c.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      {brief.questions.length > 0 && (
        <section aria-label="Open questions" className="mt-5">
          <h2 className="mb-2 font-serif text-lg font-semibold text-teal">Questions still open with the client</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {brief.questions.map((q, n) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a read-only list in a fixed order
              <li key={n}>{q}</li>
            ))}
          </ol>
        </section>
      )}

      <p className="mt-8 border-t border-line pt-4 text-xs text-muted">
        This brief lives inside the link itself. It is not stored on any server, and anyone with the link can read it.{" "}
        <Link href="/" className="font-semibold text-teal underline">
          Make your own brief with BriefReady
        </Link>
      </p>
    </main>
  );
}
