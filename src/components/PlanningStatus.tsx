"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

const PHASES = [
  {
    id: "mastermind",
    label: "01 // Mastermind (Gemini)",
    detail: "Decomposing tasks, priorities, and dependencies",
  },
  {
    id: "workhorse",
    label: "02 // Workhorse (Groq)",
    detail: "Drafting dated schedule, budget categories, and checklist",
  },
  {
    id: "review",
    label: "03 // Devil's Advocate (Gemini)",
    detail: "Auditing dates, budget cap, and missing logistics",
  },
  {
    id: "finalize",
    label: "04 // Server Verification",
    detail: "Running deterministic cents arithmetic and schema checks",
  },
];

export function PlanningStatus() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev < PHASES.length - 1 ? prev + 1 : prev));
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      aria-live="polite"
      aria-label="Planning progress"
      className="rounded-2xl border-2 border-[#24231F] bg-[#D9F36A] p-6 shadow-[6px_6px_0px_#24231F]"
    >
      <div className="flex items-center gap-3">
        <Loader2 size={20} className="animate-spin text-[#24231F]" aria-hidden="true" />
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.15em] text-[#24231F]">
            Sequential Multi-Agent Pipeline Active
          </p>
          <h3 className="text-lg font-bold text-[#24231F]">
            {PHASES[activeIndex].label}
          </h3>
        </div>
      </div>

      <p className="mt-2 text-sm text-[#24231F]/85">
        {PHASES[activeIndex].detail}. Please wait — the server executes each stage sequentially and may run one automatic revision pass if needed.
      </p>

      <ol className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {PHASES.map((phase, idx) => {
          const isCurrent = idx === activeIndex;
          const isDone = idx < activeIndex;
          return (
            <li
              key={phase.id}
              className={`rounded-xl border border-[#24231F] px-3.5 py-2.5 text-xs ${
                isCurrent
                  ? "bg-[#24231F] font-semibold text-[#F4F0E6]"
                  : isDone
                    ? "bg-[#FAF7F0] text-[#24231F]"
                    : "bg-[#F4F0E6]/60 text-[#24231F]/65"
              }`}
            >
              <span className="block font-mono uppercase">{phase.label}</span>
              <span className="mt-1 block opacity-85">
                {isCurrent ? "In progress..." : isDone ? "Stage queued/completed" : "Pending"}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
