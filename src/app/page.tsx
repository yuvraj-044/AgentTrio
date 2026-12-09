import { ArrowDown, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { EventPlannerApp } from "@/components/EventPlannerApp";

const AGENTS = [
  {
    code: "01",
    name: "Mastermind",
    provider: "Gemini",
    role: "Decomposes your brief into ordered tasks, dependencies, priorities, and target dates.",
    accent: "bg-[#D9F36A]",
  },
  {
    code: "02",
    name: "Workhorse",
    provider: "Groq",
    role: "Shapes the timeline, category budget allocations, and actionable preparation checklist.",
    accent: "bg-[#F05A3A] text-white",
  },
  {
    code: "03",
    name: "Devil’s Advocate",
    provider: "Gemini",
    role: "Audits omissions, date collisions, and budget caps—triggering at most one revision pass.",
    accent: "bg-[#24231F] text-[#F4F0E6]",
  },
];

export default function Home() {
  return (
    <main id="top" className="min-h-screen bg-[#F4F0E6] text-[#24231F]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#24231F] py-5">
          <a
            href="#top"
            className="inline-flex items-center gap-3 font-bold tracking-tight text-[#24231F]"
            aria-label="The Agent Trio home"
          >
            <span className="flex size-10 items-center justify-center rounded-xl border-2 border-[#24231F] bg-[#D9F36A] text-[#24231F] shadow-[2px_2px_0px_#24231F]">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <span className="text-lg">The Agent Trio</span>
          </a>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#24231F] bg-[#FAF7F0] px-3 py-1 font-mono text-xs font-semibold">
              GEMINI + GROQ
            </span>
            <a
              href="#planner"
              className="rounded-full border-2 border-[#24231F] bg-[#F05A3A] px-4 py-1.5 text-xs font-bold text-white transition hover:bg-[#d94d30]"
            >
              Start Planning
            </a>
          </div>
        </header>

        <section className="grid gap-10 border-b-2 border-[#24231F] py-12 lg:grid-cols-[1.2fr_0.8fr] lg:py-16">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#24231F] bg-[#D9F36A] px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-wider">
              Electric Citrus Editorial // Verified Multi-Agent Planner
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl">
              Three minds.{" "}
              <span className="inline-block bg-[#F05A3A] px-2 text-white">One verified</span>{" "}
              event plan.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-[#24231F]/80 sm:text-lg">
              Turn a rough event brief into a dependency-checked schedule, integer-cent verified
              budget, and interactive checklist—reviewed sequentially by three specialized AI agents.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a
                href="#planner"
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#24231F] bg-[#24231F] px-5 py-3 text-sm font-bold text-[#F4F0E6] shadow-[4px_4px_0px_#F05A3A] transition hover:translate-x-[-1px] hover:translate-y-[-1px]"
              >
                Build your event plan <ArrowDown size={16} aria-hidden="true" />
              </a>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#24231F]/75">
                <ShieldCheck size={16} className="text-[#F05A3A]" aria-hidden="true" />
                Server-only keys &amp; Zod validation
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#24231F]/75">
                <Timer size={16} className="text-[#24231F]" aria-hidden="true" />
                Max 1 correction cycle
              </span>
            </div>
          </div>

          <div className="grid gap-3">
            {AGENTS.map((agent) => (
              <article
                key={agent.code}
                className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#24231F]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex size-7 items-center justify-center rounded-lg border border-[#24231F] font-mono text-xs font-bold ${agent.accent}`}
                    >
                      {agent.code}
                    </span>
                    <h2 className="text-base font-bold">{agent.name}</h2>
                  </div>
                  <span className="rounded-full border border-[#A7A99A] bg-[#F4F0E6] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#24231F]/80">
                    {agent.provider}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-[#24231F]/80">{agent.role}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="planner" className="py-10 sm:py-12">
          <EventPlannerApp />
        </section>

        <footer className="flex flex-col justify-between gap-3 border-t-2 border-[#24231F] py-6 text-xs text-[#24231F]/75 sm:flex-row sm:items-center">
          <p>© 2026 The Agent Trio — AI Event Planner</p>
          <p>
            Planning aid only. Server validates structure &amp; budget math; vendor quotes and
            availability are not guaranteed.
          </p>
        </footer>
      </div>
    </main>
  );
}
