"use client";

import { useState } from "react";
import { CheckSquare, Square } from "lucide-react";

interface InteractiveChecklistProps {
  items: string[];
}

export function InteractiveChecklist({ items }: InteractiveChecklistProps) {
  const [checkedIndices, setCheckedIndices] = useState<number[]>([]);

  function toggleItem(index: number) {
    setCheckedIndices((prev) =>
      prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index],
    );
  }

  function markAll() {
    setCheckedIndices(items.map((_, idx) => idx));
  }

  function clearAll() {
    setCheckedIndices([]);
  }

  const completedCount = checkedIndices.length;

  return (
    <section
      aria-labelledby="checklist-heading"
      className="rounded-2xl border-2 border-[#24231F] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#24231F]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#A7A99A]/60 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#24231F]/70">
            Workhorse // Action Items
          </p>
          <h2 id="checklist-heading" className="mt-1 text-2xl font-bold tracking-tight">
            Interactive Checklist
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#24231F] bg-[#D9F36A] px-3 py-1 font-mono text-xs font-bold">
            {completedCount}/{items.length} done
          </span>
          <button
            type="button"
            onClick={markAll}
            className="rounded-lg border border-[#24231F] bg-[#F4F0E6] px-2.5 py-1 text-xs font-semibold hover:bg-[#D9F36A]"
          >
            Mark all
          </button>
          <button
            type="button"
            onClick={clearAll}
            className="rounded-lg border border-[#24231F] bg-[#F4F0E6] px-2.5 py-1 text-xs font-semibold hover:bg-[#F05A3A] hover:text-white"
          >
            Clear
          </button>
        </div>
      </div>

      <ul className="mt-4 space-y-2" aria-label="Action checklist">
        {items.map((item, index) => {
          const isChecked = checkedIndices.includes(index);
          const inputId = `checklist-item-${index}`;
          return (
            <li key={`${item}-${index}`}>
              <label
                htmlFor={inputId}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 text-sm transition ${
                  isChecked
                    ? "border-[#24231F] bg-[#D9F36A]/45 text-[#24231F]/75 line-through"
                    : "border-[#24231F] bg-[#F4F0E6] text-[#24231F] hover:bg-[#FAF7F0]"
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleItem(index)}
                  className="sr-only"
                />
                <span className="mt-0.5 shrink-0 text-[#24231F]" aria-hidden="true">
                  {isChecked ? <CheckSquare size={18} /> : <Square size={18} />}
                </span>
                <span className="leading-5">{item}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
