const DAY_DATE = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const DAY_DATE_YEAR = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

/** "Wed 26 Nov", with the year when it is not this year; '' for a bad date. */
export function dayDate(iso: string | Date | null | undefined, now = new Date()): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return (date.getFullYear() === now.getFullYear() ? DAY_DATE : DAY_DATE_YEAR).format(date).replace(',', '');
}

/** Whole days from now until the date, never below 0. */
export function daysLeft(iso: string | null | undefined, now = new Date()): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime() - now.getTime();
  return Number.isNaN(ms) ? 0 : Math.max(0, Math.ceil(ms / 86_400_000));
}

/** The day a 7-day restore window would end if the resume were replaced now. */
export function restoreUntilFromNow(days: number, now = new Date()): Date {
  return new Date(now.getTime() + days * 86_400_000);
}
