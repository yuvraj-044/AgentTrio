"use client";

import { Plus, Sparkles, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { getTodayUtcDateString } from "@/lib/planning/dates";
import { PlanRequestSchema, type ApiErrorIssue, type PlanRequestInput } from "@/lib/planning/schemas";

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "JPY"];

export interface EventFormValues {
  eventType: string;
  eventDate: string;
  budget: string;
  currency: string;
  guestCount: string;
  description: string;
  preferences: string[];
}

interface EventFormProps {
  values: EventFormValues;
  onChange: (next: EventFormValues) => void;
  onSubmit: (payload: PlanRequestInput) => void;
  isSubmitting: boolean;
  fieldErrors: Record<string, string>;
}

export function createInitialFormValues(): EventFormValues {
  return {
    eventType: "",
    eventDate: "",
    budget: "",
    currency: "USD",
    guestCount: "",
    description: "",
    preferences: [],
  };
}

export function mapIssuesToFieldErrors(issues: ApiErrorIssue[] | undefined): Record<string, string> {
  if (!issues || issues.length === 0) {
    return {};
  }

  const mapped: Record<string, string> = {};
  for (const issue of issues) {
    const topKey = issue.path.split(".")[0] || "request";
    if (!mapped[topKey]) {
      mapped[topKey] = issue.message;
    }
  }
  return mapped;
}

export function EventForm({
  values,
  onChange,
  onSubmit,
  isSubmitting,
  fieldErrors,
}: EventFormProps) {
  const [preferenceDraft, setPreferenceDraft] = useState("");
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

  const mergedErrors = { ...localErrors, ...fieldErrors };
  const todayUtc = getTodayUtcDateString();

  function updateField<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    if (localErrors[key]) {
      setLocalErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    onChange({ ...values, [key]: value });
  }

  function handleAddPreference() {
    const trimmed = preferenceDraft.trim();
    if (!trimmed) {
      return;
    }
    if (values.preferences.length >= 20) {
      setLocalErrors((prev) => ({ ...prev, preferences: "You can add at most 20 preferences." }));
      return;
    }
    if (trimmed.length > 200) {
      setLocalErrors((prev) => ({
        ...prev,
        preferences: "Each preference must be at most 200 characters.",
      }));
      return;
    }
    setLocalErrors((prev) => {
      const next = { ...prev };
      delete next.preferences;
      return next;
    });
    onChange({ ...values, preferences: [...values.preferences, trimmed] });
    setPreferenceDraft("");
  }

  function handleRemovePreference(index: number) {
    onChange({
      ...values,
      preferences: values.preferences.filter((_, idx) => idx !== index),
    });
  }

  function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }

    const pendingPref = preferenceDraft.trim();
    const collectedPreferences = pendingPref
      ? [...values.preferences, pendingPref]
      : values.preferences;

    const candidate: PlanRequestInput = {
      eventType: values.eventType.trim(),
      eventDate: values.eventDate.trim(),
      budget: Number(values.budget),
      currency: values.currency.trim().toUpperCase() || "USD",
      guestCount: Number(values.guestCount),
      ...(values.description.trim() ? { description: values.description.trim() } : {}),
      ...(collectedPreferences.length > 0 ? { preferences: collectedPreferences } : {}),
    };

    const parsed = PlanRequestSchema.safeParse(candidate);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "request");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setLocalErrors(nextErrors);
      return;
    }

    if (pendingPref) {
      onChange({ ...values, preferences: collectedPreferences });
      setPreferenceDraft("");
    }

    setLocalErrors({});
    onSubmit(candidate);
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#24231F] sm:p-8"
      aria-label="Event planning brief"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#A7A99A]/60 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#24231F]/70">
            01 // Event Brief
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#24231F]">
            Tell the trio what you’re planning
          </h2>
        </div>
        <span className="rounded-full border border-[#24231F] bg-[#D9F36A] px-3 py-1 text-xs font-semibold text-[#24231F]">
          * Required fields
        </span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="eventType" className="block text-sm font-semibold text-[#24231F]">
            Event type <span className="text-[#F05A3A]" aria-hidden="true">*</span>
          </label>
          <input
            id="eventType"
            name="eventType"
            type="text"
            required
            aria-required="true"
            aria-invalid={Boolean(mergedErrors.eventType)}
            aria-describedby={mergedErrors.eventType ? "eventType-error" : "eventType-help"}
            value={values.eventType}
            onChange={(e) => updateField("eventType", e.target.value)}
            placeholder="e.g., 30th birthday dinner, product launch mixer, community hackathon"
            maxLength={80}
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] placeholder:text-[#A7A99A] focus:border-[#F05A3A] focus:outline-none"
          />
          <p id="eventType-help" className="mt-1 text-xs text-[#24231F]/65">
            2–80 characters describing the occasion.
          </p>
          {mergedErrors.eventType && (
            <p id="eventType-error" role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.eventType}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="eventDate" className="block text-sm font-semibold text-[#24231F]">
            Event date <span className="text-[#F05A3A]" aria-hidden="true">*</span>
          </label>
          <input
            id="eventDate"
            name="eventDate"
            type="date"
            required
            min={todayUtc}
            aria-required="true"
            aria-invalid={Boolean(mergedErrors.eventDate)}
            aria-describedby={mergedErrors.eventDate ? "eventDate-error" : "eventDate-help"}
            value={values.eventDate}
            onChange={(e) => updateField("eventDate", e.target.value)}
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] focus:border-[#F05A3A] focus:outline-none"
          />
          <p id="eventDate-help" className="mt-1 text-xs text-[#24231F]/65">
            Today (UTC) or later.
          </p>
          {mergedErrors.eventDate && (
            <p id="eventDate-error" role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.eventDate}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="guestCount" className="block text-sm font-semibold text-[#24231F]">
            Guest count <span className="text-[#F05A3A]" aria-hidden="true">*</span>
          </label>
          <input
            id="guestCount"
            name="guestCount"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={100000}
            step={1}
            aria-required="true"
            aria-invalid={Boolean(mergedErrors.guestCount)}
            aria-describedby={mergedErrors.guestCount ? "guestCount-error" : "guestCount-help"}
            value={values.guestCount}
            onChange={(e) => updateField("guestCount", e.target.value)}
            placeholder="35"
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] placeholder:text-[#A7A99A] focus:border-[#F05A3A] focus:outline-none"
          />
          <p id="guestCount-help" className="mt-1 text-xs text-[#24231F]/65">
            Whole number between 1 and 100,000.
          </p>
          {mergedErrors.guestCount && (
            <p id="guestCount-error" role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.guestCount}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="budget" className="block text-sm font-semibold text-[#24231F]">
            Total budget <span className="text-[#F05A3A]" aria-hidden="true">*</span>
          </label>
          <input
            id="budget"
            name="budget"
            type="number"
            inputMode="decimal"
            required
            min={0.01}
            max={1000000000}
            step="0.01"
            aria-required="true"
            aria-invalid={Boolean(mergedErrors.budget)}
            aria-describedby={mergedErrors.budget ? "budget-error" : "budget-help"}
            value={values.budget}
            onChange={(e) => updateField("budget", e.target.value)}
            placeholder="2500"
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] placeholder:text-[#A7A99A] focus:border-[#F05A3A] focus:outline-none"
          />
          <p id="budget-help" className="mt-1 text-xs text-[#24231F]/65">
            Hard cap in major currency units (up to 2 decimals).
          </p>
          {mergedErrors.budget && (
            <p id="budget-error" role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.budget}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="currency" className="block text-sm font-semibold text-[#24231F]">
            Currency
          </label>
          <select
            id="currency"
            name="currency"
            aria-invalid={Boolean(mergedErrors.currency)}
            value={values.currency}
            onChange={(e) => updateField("currency", e.target.value)}
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm font-medium text-[#24231F] focus:border-[#F05A3A] focus:outline-none"
          >
            {CURRENCY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-[#24231F]/65">Display currency for allocations.</p>
          {mergedErrors.currency && (
            <p role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.currency}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <label htmlFor="description" className="block text-sm font-semibold text-[#24231F]">
              Brief &amp; context <span className="font-normal text-[#A7A99A]">(optional)</span>
            </label>
            <span className="font-mono text-xs text-[#24231F]/60">
              {values.description.length}/2000
            </span>
          </div>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={2000}
            aria-invalid={Boolean(mergedErrors.description)}
            aria-describedby={mergedErrors.description ? "description-error" : undefined}
            value={values.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Location vibe, timing constraints, theme, or key priorities..."
            className="mt-1.5 w-full rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] placeholder:text-[#A7A99A] focus:border-[#F05A3A] focus:outline-none"
          />
          {mergedErrors.description && (
            <p id="description-error" role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.description}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="preference-input" className="block text-sm font-semibold text-[#24231F]">
            Preferences &amp; constraints{" "}
            <span className="font-normal text-[#A7A99A]">(optional, up to 20)</span>
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              id="preference-input"
              type="text"
              maxLength={200}
              value={preferenceDraft}
              onChange={(e) => setPreferenceDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddPreference();
                }
              }}
              placeholder="e.g., Vegetarian menu, Wheelchair accessible venue"
              className="flex-1 rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2.5 text-sm text-[#24231F] placeholder:text-[#A7A99A] focus:border-[#F05A3A] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddPreference}
              disabled={!preferenceDraft.trim() || values.preferences.length >= 20}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#24231F] bg-[#D9F36A] px-4 py-2.5 text-sm font-bold text-[#24231F] transition hover:bg-[#cde953] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} aria-hidden="true" />
              Add
            </button>
          </div>
          {mergedErrors.preferences && (
            <p role="alert" className="mt-1 text-xs font-semibold text-[#F05A3A]">
              {mergedErrors.preferences}
            </p>
          )}

          {values.preferences.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Added preferences">
              {values.preferences.map((pref, index) => (
                <li
                  key={`${pref}-${index}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#24231F] bg-[#F4F0E6] px-3 py-1 text-xs font-medium text-[#24231F]"
                >
                  <span>{pref}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePreference(index)}
                    aria-label={`Remove preference ${pref}`}
                    className="rounded-full p-0.5 text-[#24231F]/70 hover:bg-[#F05A3A] hover:text-white focus-visible:outline-2 focus-visible:outline-[#24231F]"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-7 flex flex-col items-stretch justify-between gap-4 border-t border-[#A7A99A]/60 pt-5 sm:flex-row sm:items-center">
        <p className="text-xs leading-5 text-[#24231F]/75">
          All calculations are verified on the server. AI suggestions are planning aids, not vendor quotes.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#24231F] bg-[#F05A3A] px-6 py-3 text-sm font-bold text-white shadow-[3px_3px_0px_#24231F] transition hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[4px_4px_0px_#24231F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24231F] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          <Sparkles size={16} aria-hidden="true" />
          {isSubmitting ? "Running Agent Trio..." : "Generate Verified Plan"}
        </button>
      </div>
    </form>
  );
}
