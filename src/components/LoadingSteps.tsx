"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Hiding personal details (Privacy Shield)",
  "Reading the request",
  "Spotting vague words and dates",
  "Asking the AI for suggestions",
  "Checking every quote",
  "Picking the checklist for this project type",
  "Writing the questions",
];

/** Shows what BriefReady is doing while the analysis runs (usually 2–5 seconds). */
export function LoadingSteps() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 700);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mt-4 rounded-lg bg-soft p-3" role="status" aria-live="polite">
      <ol className="space-y-1 text-sm">
        {STEPS.map((s, i) => (
          <li key={s} className={i < step ? "text-ok" : i === step ? "font-semibold text-ink" : "text-muted"}>
            <span aria-hidden className="mr-2 inline-block w-4">
              {i < step ? "✓" : i === step ? "…" : "·"}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}
