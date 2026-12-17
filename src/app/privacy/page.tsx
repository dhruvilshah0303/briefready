import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "How BriefReady handles your data" };

// Plain-language data handling, asked for in Round 3 user testing (“I would prefer to know exactly
// how client information is handled before using it for confidential projects”).
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 text-ink-2">
      <Link href="/" className="text-sm font-semibold text-teal hover:underline">
        ← Back to BriefReady
      </Link>
      <h1 className="mt-3 font-serif text-4xl font-bold text-teal">How BriefReady handles your data</h1>
      <p className="mt-3">
        Client messages often contain names, phone numbers and business details. This page says exactly what happens to them, step by step.
      </p>

      <h2 className="mt-8 font-serif text-2xl font-semibold text-ink">1. Before anything leaves your browser</h2>
      <p className="mt-2">
        When you paste a message, the <b>Privacy Shield</b> runs on your own device and replaces these with placeholders such as{" "}
        <code>[PHONE 1]</code>:
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>phone numbers (mobile and landline), email addresses and UPI IDs</li>
        <li>Aadhaar numbers, PAN and GST numbers, PIN codes</li>
        <li>addresses written with a keyword (“address:”, “shop no.”, “flat”…)</li>
        <li>names after a title or intro (“Dr. Mehta”, “this is Priya”), after a relation (“my nephew Rohan”), before an action (“Rahul will approve”) or in a sign-off</li>
      </ul>
      <p className="mt-2">
        <b>It can miss things:</b> a name standing alone (“Rahul and I discussed it”), a name in lower case, an address with no keyword, and
        business names (kept on purpose, because they are not personal). That is why the first screen has{" "}
        <b>“See exactly what will be sent”</b>: check it, and remove anything confidential from the text yourself before you press Analyse.
        If a detail is still in the text when you press Analyse, nothing is sent.
      </p>

      <h2 className="mt-8 font-serif text-2xl font-semibold text-ink">2. What is sent, and to whom</h2>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="bg-soft text-left">
            <th className="p-2">Where</th>
            <th className="p-2">What it receives</th>
            <th className="p-2">What it keeps</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-line align-top">
            <td className="p-2 font-semibold">Your browser</td>
            <td className="p-2">Everything, including the real details</td>
            <td className="p-2">Your draft, so a refresh doesn’t lose work. <b>New request → Clear</b> deletes it.</td>
          </tr>
          <tr className="border-b border-line align-top">
            <td className="p-2 font-semibold">Our server (hosted on Vercel)</td>
            <td className="p-2">The message with placeholders, never the hidden details</td>
            <td className="p-2">
              Nothing. Our code processes the text in memory and never saves or logs it. There is no database and no account. The hosting
              platform keeps ordinary request records (such as time and status), not the message.
            </td>
          </tr>
          <tr className="border-b border-line align-top">
            <td className="p-2 font-semibold">Google’s Gemini AI</td>
            <td className="p-2">The same message with placeholders</td>
            <td className="p-2">
              We use Gemini’s free tier. On the free tier, Google may use the text it receives to improve its products, under Google’s own
              terms. That is the main reason the Privacy Shield exists.
            </td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-sm">
        Client replies go through exactly the same steps, with the same placeholders. If the AI is switched off or unavailable, BriefReady uses
        its own rule checks and nothing is sent to Google at all; the screen says when this happens.
      </p>

      <h2 className="mt-8 font-serif text-2xl font-semibold text-ink">3. Share links</h2>
      <p className="mt-2">
        A share link carries the brief inside the link itself, after the “#”. Browsers never send that part to a server, so we never see or store
        it. Anyone who has the link can read the brief, including any real names it contains, so share it like you would share the brief itself.
      </p>

      <h2 className="mt-8 font-serif text-2xl font-semibold text-ink">4. For confidential projects</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>Open “See exactly what will be sent” and read it before analysing.</li>
        <li>Replace anything confidential the Shield didn’t catch (a project code name, a product launch, prices you were told privately) before pasting.</li>
        <li>Don’t un-hide personal details unless they really are not personal.</li>
        <li>When you’re done, click <b>New request → Clear</b>, or clear this site’s data in your browser.</li>
      </ul>

      <p className="mt-10 border-t border-line pt-4 text-xs text-muted">
        BriefReady is a student project by Team Duo Dynamic (CodeEncoders India 2026). The code is open source, so every statement on this page
        can be checked in the repository.
      </p>
    </main>
  );
}
