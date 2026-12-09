"use client";

import { useState } from "react";
import type { ApiErrorBody, PlanRequestInput, PlanResponse } from "@/lib/planning/schemas";
import { ErrorMessage } from "./ErrorMessage";
import {
  createInitialFormValues,
  EventForm,
  mapIssuesToFieldErrors,
  type EventFormValues,
} from "./EventForm";
import { PlanningStatus } from "./PlanningStatus";
import { PlanResult } from "./PlanResult";

export function EventPlannerApp() {
  const [formValues, setFormValues] = useState<EventFormValues>(createInitialFormValues);
  const [lastSubmittedPayload, setLastSubmittedPayload] = useState<PlanRequestInput | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorState, setErrorState] = useState<{ message: string; requestId?: string } | null>(null);
  const [planResult, setPlanResult] = useState<PlanResponse | null>(null);
  const [resultCount, setResultCount] = useState(0);

  async function submitPlan(payload: PlanRequestInput) {
    if (isSubmitting) {
      return;
    }

    setLastSubmittedPayload(payload);
    setIsSubmitting(true);
    setErrorState(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const errBody = json as ApiErrorBody | null;
        const message =
          errBody?.error?.message ?? "Planning request failed. Please review your brief and try again.";
        const requestId = errBody?.error?.requestId;

        if (response.status === 400 && errBody?.error?.issues) {
          setFieldErrors(mapIssuesToFieldErrors(errBody.error.issues));
        }

        setErrorState({ message, requestId });
        return;
      }

      setPlanResult(json as PlanResponse);
      setResultCount((prev) => prev + 1);
    } catch {
      setErrorState({
        message: "Network error while contacting the planner API. Please check your connection and retry.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <EventForm
        values={formValues}
        onChange={setFormValues}
        onSubmit={submitPlan}
        isSubmitting={isSubmitting}
        fieldErrors={fieldErrors}
      />

      {isSubmitting && <PlanningStatus />}

      {errorState && !isSubmitting && (
        <ErrorMessage
          message={errorState.message}
          requestId={errorState.requestId}
          onRetry={lastSubmittedPayload ? () => submitPlan(lastSubmittedPayload) : undefined}
        />
      )}

      {planResult && !isSubmitting && (
        <PlanResult result={planResult} checklistKey={`plan-${resultCount}`} />
      )}
    </div>
  );
}
