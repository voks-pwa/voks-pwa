const WIB_TIMEZONE = "Asia/Jakarta";

const wibFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: WIB_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar date key (YYYY-MM-DD) in WIB for a Date or ISO timestamp. */
export function wibDateKey(input: Date | string = new Date()): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return wibFormatter.format(date);
}

/** Whole days from date key a to date key b (both YYYY-MM-DD). */
export function wibDaysBetween(a: string, b: string): number {
  const da = new Date(`${a.slice(0, 10)}T00:00:00Z`).getTime();
  const db = new Date(`${b.slice(0, 10)}T00:00:00Z`).getTime();
  return Math.round((db - da) / (1000 * 60 * 60 * 24));
}
