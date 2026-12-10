/** Three-step explainer on the start screen, so first-time users know what to expect. */
export function HowItWorks() {
  const steps = [
    { n: "1", title: "Paste", text: "Drop in one client message from WhatsApp, email or anywhere else." },
    { n: "2", title: "Check", text: "See what’s confirmed (with the client’s words), what’s vague and what’s missing." },
    { n: "3", title: "Ask", text: "Copy the top 5 questions. When the client replies, paste it and the brief updates." },
  ];
  return (
    <section aria-label="How it works" className="mt-8 grid gap-3 sm:grid-cols-3">
      {steps.map((s) => (
        <div key={s.n} className="rounded-xl border border-line bg-white p-4">
          <div className="font-serif text-2xl font-bold text-orange">{s.n}</div>
          <h2 className="mt-1 font-semibold">{s.title}</h2>
          <p className="mt-1 text-sm text-ink-2">{s.text}</p>
        </div>
      ))}
    </section>
  );
}
