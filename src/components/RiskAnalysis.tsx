import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { Finding, Review } from "@/lib/planning/schemas";

interface RiskAnalysisProps {
  review: Review;
  correctionAttempted: boolean;
}

function severityStyles(severity: Finding["severity"]) {
  switch (severity) {
    case "critical":
      return {
        label: "CRITICAL",
        badgeClass: "bg-[#F05A3A] text-white border-[#24231F]",
        Icon: ShieldAlert,
      };
    case "major":
      return {
        label: "MAJOR",
        badgeClass: "bg-[#24231F] text-[#D9F36A] border-[#24231F]",
        Icon: AlertTriangle,
      };
    case "minor":
      return {
        label: "MINOR",
        badgeClass: "bg-[#D9F36A] text-[#24231F] border-[#24231F]",
        Icon: Info,
      };
  }
}

export function RiskAnalysis({ review, correctionAttempted }: RiskAnalysisProps) {
  const criticalCount = review.findings.filter((f) => f.severity === "critical").length;
  const majorCount = review.findings.filter((f) => f.severity === "major").length;
  const minorCount = review.findings.filter((f) => f.severity === "minor").length;

  return (
    <section
      aria-labelledby="risk-analysis-heading"
      className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#24231F]"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[#A7A99A]/60 pb-4 md:flex-row md:items-center">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#24231F]/70">
            Devil’s Advocate // Review &amp; Risk Analysis
          </p>
          <h2 id="risk-analysis-heading" className="mt-1 text-2xl font-bold tracking-tight">
            {review.passed
              ? "Plan passed independent review"
              : "Plan completed with unresolved review findings"}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#24231F] px-3.5 py-1 text-xs font-bold ${
              review.passed
                ? "bg-[#D9F36A] text-[#24231F]"
                : "bg-[#F05A3A] text-white"
            }`}
          >
            {review.passed ? (
              <CheckCircle2 size={14} aria-hidden="true" />
            ) : (
              <AlertTriangle size={14} aria-hidden="true" />
            )}
            <span>{review.passed ? "REVIEW PASSED" : "UNRESOLVED ISSUES"}</span>
          </span>

          <span className="rounded-full border border-[#24231F] bg-[#F4F0E6] px-3 py-1 font-mono text-xs font-semibold text-[#24231F]">
            {correctionAttempted ? "1 Correction Pass Run" : "Passed First Pass"}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
        <span className="rounded-lg border border-[#A7A99A] bg-[#F4F0E6] px-2.5 py-1">
          Critical: {criticalCount}
        </span>
        <span className="rounded-lg border border-[#A7A99A] bg-[#F4F0E6] px-2.5 py-1">
          Major: {majorCount}
        </span>
        <span className="rounded-lg border border-[#A7A99A] bg-[#F4F0E6] px-2.5 py-1">
          Minor: {minorCount}
        </span>
      </div>

      {review.findings.length === 0 ? (
        <div className="mt-4 rounded-xl border border-[#24231F]/30 bg-[#F4F0E6] p-4 text-sm text-[#24231F]/85">
          No omissions, budget errors, or scheduling conflicts were flagged by Devil’s Advocate.
        </div>
      ) : (
        <ul className="mt-4 space-y-3" aria-label="Review findings">
          {review.findings.map((finding, index) => {
            const { label, badgeClass, Icon } = severityStyles(finding.severity);
            return (
              <li
                key={`${finding.category}-${index}`}
                className="rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${badgeClass}`}
                  >
                    <Icon size={12} aria-hidden="true" />
                    {label}
                  </span>
                  <span className="rounded-md border border-[#A7A99A] bg-[#FAF7F0] px-2 py-0.5 font-mono text-[11px] uppercase text-[#24231F]/80">
                    {finding.category.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold text-[#24231F]">{finding.message}</p>
                <p className="mt-1 text-xs leading-5 text-[#24231F]/80">
                  <span className="font-semibold">Suggested action:</span> {finding.suggestion}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
