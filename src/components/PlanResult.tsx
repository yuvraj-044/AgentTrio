import type { PlanResponse } from "@/lib/planning/schemas";
import { BudgetBreakdown } from "./BudgetBreakdown";
import { InteractiveChecklist } from "./InteractiveChecklist";
import { RiskAnalysis } from "./RiskAnalysis";
import { ScheduleList } from "./ScheduleList";

interface PlanResultProps {
  result: PlanResponse;
  checklistKey: string;
}

export function PlanResult({ result, checklistKey }: PlanResultProps) {
  return (
    <div className="space-y-6" aria-label="Generated event plan">
      {/* Review & risk analysis intentionally appears before plan details */}
      <RiskAnalysis review={result.review} correctionAttempted={result.correctionAttempted} />

      <div className="grid gap-6 lg:grid-cols-2">
        <BudgetBreakdown
          categories={result.plan.budgetCategories}
          summary={result.plan.budgetSummary}
        />
        <InteractiveChecklist key={checklistKey} items={result.plan.checklist} />
      </div>

      <ScheduleList schedule={result.plan.schedule} taskBreakdown={result.taskBreakdown} />
    </div>
  );
}
