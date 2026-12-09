import { formatCurrency } from "@/lib/planning/money";
import type { BudgetCategory, BudgetSummary } from "@/lib/planning/schemas";

interface BudgetBreakdownProps {
  categories: BudgetCategory[];
  summary: BudgetSummary;
}

export function BudgetBreakdown({ categories, summary }: BudgetBreakdownProps) {
  const utilizationPct =
    summary.budget > 0 ? Math.min(100, Math.round((summary.allocated / summary.budget) * 100)) : 0;

  return (
    <section
      aria-labelledby="budget-heading"
      className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#24231F]"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#A7A99A]/60 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#24231F]/70">
            Workhorse // Budget Allocation
          </p>
          <h2 id="budget-heading" className="mt-1 text-2xl font-bold tracking-tight">
            Budget Breakdown
          </h2>
        </div>
        <span className="rounded-full border border-[#24231F] bg-[#D9F36A] px-3 py-1 font-mono text-xs font-bold">
          Server-verified in {summary.currency}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#24231F]/70">
            Total Cap
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#24231F]">
            {formatCurrency(summary.budget, summary.currency)}
          </p>
        </div>
        <div className="rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#24231F]/70">
            Allocated
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#F05A3A]">
            {formatCurrency(summary.allocated, summary.currency)}
          </p>
        </div>
        <div className="rounded-xl border-2 border-[#24231F] bg-[#D9F36A] p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#24231F]/80">
            Remaining Buffer
          </p>
          <p className="mt-1 text-xl font-extrabold text-[#24231F]">
            {formatCurrency(summary.remaining, summary.currency)}
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span>Budget utilization</span>
          <span className="font-mono">{utilizationPct}% allocated</span>
        </div>
        <div
          className="mt-1.5 h-3 w-full overflow-hidden rounded-full border border-[#24231F] bg-[#F4F0E6]"
          role="progressbar"
          aria-valuenow={utilizationPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Budget utilization percentage"
        >
          <div
            className="h-full transition-all"
            style={{
              width: `${utilizationPct}%`,
              backgroundColor: utilizationPct >= 95 ? "#F05A3A" : "#24231F",
            }}
          />
        </div>
      </div>

      <ul className="mt-5 divide-y divide-[#A7A99A]/50 rounded-xl border border-[#24231F] bg-[#F4F0E6]">
        {categories.map((category) => {
          const share =
            summary.budget > 0 ? Math.round((category.amount / summary.budget) * 100) : 0;
          return (
            <li key={category.name} className="p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-[#24231F]">{category.name}</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-xs text-[#24231F]/65">{share}%</span>
                  <span className="font-mono text-sm font-bold text-[#24231F]">
                    {formatCurrency(category.amount, summary.currency)}
                  </span>
                </div>
              </div>
              {category.notes && (
                <p className="mt-1 text-xs leading-5 text-[#24231F]/75">{category.notes}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
