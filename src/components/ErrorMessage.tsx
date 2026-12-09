"use client";

import { AlertOctagon, RotateCcw } from "lucide-react";

interface ErrorMessageProps {
  message: string;
  requestId?: string;
  onRetry?: () => void;
}

export function ErrorMessage({ message, requestId, onRetry }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#24231F] bg-[#F05A3A] p-5 text-white shadow-[5px_5px_0px_#24231F] sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon size={22} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h3 className="text-base font-bold">Unable to complete planning</h3>
          <p className="mt-1 text-sm text-white/95">{message}</p>
          {requestId && (
            <p className="mt-1.5 font-mono text-xs text-white/80">
              Reference ID: {requestId}
            </p>
          )}
        </div>
      </div>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#24231F] bg-[#F4F0E6] px-4 py-2 text-xs font-bold text-[#24231F] transition hover:bg-[#D9F36A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#24231F]"
        >
          <RotateCcw size={14} aria-hidden="true" />
          Retry Request
        </button>
      )}
    </div>
  );
}
