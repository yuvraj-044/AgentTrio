/** Returns true when `value` is finite and has at most two decimal places. */
export function hasAtMostTwoDecimals(value: number): boolean {
  if (!Number.isFinite(value)) {
    return false;
  }

  const scaled = value * 100;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

/** Converts a major-unit currency amount (up to 2 decimal places) to integer cents. */
export function toCents(value: number): number {
  return Math.round(value * 100);
}

/** Converts integer cents back to a major-unit number rounded to two decimal places. */
export function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}

/** Formats a major-unit currency amount with `Intl.NumberFormat`, falling back safely on unknown codes. */
export function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
