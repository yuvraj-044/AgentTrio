import { ArrowDown, ArrowRight, CalendarDays, Check, Compass, Sparkles } from "lucide-react";

const steps = [
  { number: "01", title: "Break it down", detail: "Mastermind maps the moving parts." },
  { number: "02", title: "Make it practical", detail: "Workhorse shapes a schedule and budget." },
  { number: "03", title: "Check every angle", detail: "Devil’s Advocate looks for what’s missing." },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <div className="mx-auto max-w-7xl px-6 md:px-10">
        <header className="flex h-20 items-center justify-between border-b border-[var(--line)]">
          <a href="#top" className="flex items-center gap-3 font-semibold tracking-tight" aria-label="The Agent Trio home">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--green)] text-white">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <span>The Agent Trio</span>
          </a>
          <span className="hidden rounded-full border border-[var(--line)] px-4 py-2 text-xs font-medium tracking-wide text-[var(--muted)] sm:inline-flex">
            YOUR EVENT, THOUGHTFULLY PLANNED
          </span>
        </header>

        <section id="top" className="grid min-h-[650px] items-center gap-14 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
          <div className="relative z-10">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full bg-[#e8ede5] px-4 py-2 text-sm font-medium text-[var(--green)]">
              <span className="size-2 rounded-full bg-[#6e9b72]" />
              A little more clarity for the big day
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[1.04] tracking-[-0.055em] md:text-7xl">
              Big idea. <span className="text-[var(--green)]">Calm plan.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--muted)]">
              From the first guest to the final detail, three AI collaborators help turn your event idea into a plan you can actually use.
            </p>
            <a
              href="#how-it-works"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-[var(--green)] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#244a36] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--green)]"
            >
              See how it works <ArrowDown size={16} aria-hidden="true" />
            </a>
            <div className="mt-14 flex items-center gap-3 text-sm text-[var(--muted)]">
              <span className="flex -space-x-2" aria-hidden="true">
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[var(--paper)] bg-[#d9c9ae] text-[10px] font-bold text-[#5e4e3d]">M</span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[var(--paper)] bg-[#c9d8c8] text-[10px] font-bold text-[#385a40]">W</span>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-[var(--paper)] bg-[#e7d3c2] text-[10px] font-bold text-[#76553b]">D</span>
              </span>
              Three perspectives, one clearer plan
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:mr-4">
            <div className="absolute -right-12 -top-12 size-52 rounded-full bg-[#e4e8dc] blur-3xl" />
            <div className="absolute -bottom-12 -left-12 size-48 rounded-full bg-[#efe1d3] blur-3xl" />
            <div className="relative rotate-1 rounded-[2rem] border border-white/80 bg-white p-5 shadow-[0_30px_100px_-45px_rgba(36,54,42,0.35)] sm:p-7">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--muted)]">Your planning snapshot</p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight">A day worth gathering for</h2>
                </div>
                <span className="rounded-xl bg-[#f0f3ed] p-2.5 text-[var(--green)]"><CalendarDays size={19} aria-hidden="true" /></span>
              </div>
              <div className="mt-7 space-y-3">
                {[
                  ["The idea", "A celebration with your people"],
                  ["The moving parts", "A timeline that makes sense"],
                  ["The details", "A budget with room to breathe"],
                ].map(([label, value], index) => (
                  <div key={label} className="flex items-center gap-4 rounded-2xl bg-[#f8f8f5] p-4">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[var(--green)] shadow-sm">
                      {index === 2 ? <Check size={17} aria-hidden="true" /> : <span className="text-xs font-semibold">0{index + 1}</span>}
                    </span>
                    <div>
                      <p className="text-xs text-[var(--muted)]">{label}</p>
                      <p className="mt-0.5 text-sm font-medium">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#315d45] p-4 text-white">
                <span className="flex size-9 items-center justify-center rounded-full bg-white/15"><Compass size={17} aria-hidden="true" /></span>
                <div className="flex-1">
                  <p className="text-sm font-medium">A plan made from your priorities</p>
                  <p className="mt-0.5 text-xs text-white/70">Thought through, then reviewed.</p>
                </div>
                <ArrowRight size={16} className="text-white/75" aria-hidden="true" />
              </div>
              <p className="mt-4 text-center text-xs text-[var(--muted)]">No booking promises. Just a better place to start.</p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-t border-[var(--line)] py-16 md:py-20">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--green)]">How it comes together</p>
              <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Three helpful minds. One clear direction.</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-[var(--muted)]">Each collaborator has a distinct job, so your plan gets built and checked from more than one angle.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="rounded-3xl border border-[var(--line)] bg-white/60 p-6 md:p-7">
                <p className="text-xs font-semibold tracking-[0.15em] text-[var(--green)]">{step.number}</p>
                <h3 className="mt-8 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{step.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-[var(--line)] py-7 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 The Agent Trio</p>
          <p>Planning help for life’s good gatherings.</p>
        </footer>
      </div>
    </main>
  );
}
