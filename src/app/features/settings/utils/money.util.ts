const LONG_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** "$12.00"; '' when there is no amount. */
export function money(amount: number | null | undefined, currency: string | null | undefined = 'USD'): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '';
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

/** "Jan 12, 2027"; '' for a missing or bad date. */
export function longDate(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : LONG_DATE.format(date);
}

/** "Jan 12"; '' for a missing or bad date. */
export function shortDay(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : SHORT_DATE.format(date);
}

/** A month or a year from today, for "Renews on …" before checkout. */
export function renewalFromToday(cycle: 'monthly' | 'yearly', now = new Date()): Date {
  const next = new Date(now);
  if (cycle === 'yearly') next.setFullYear(next.getFullYear() + 1);
  else next.setMonth(next.getMonth() + 1);
  return next;
}
