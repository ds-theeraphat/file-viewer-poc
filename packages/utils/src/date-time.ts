// The date and time module: date-fns (re-exported, the one place apps import it from), the user's date/time display
// formats, and time zone math. Add date and time logic here; do not import date-fns directly.
export * from "date-fns";

export function formatDate(date: Date | string | number | undefined, opts: Intl.DateTimeFormatOptions = {}) {
  if (!date) return "";

  try {
    return new Intl.DateTimeFormat("en-US", {
      month: opts.month ?? "long",
      day: opts.day ?? "numeric",
      year: opts.year ?? "numeric",
      ...opts,
    }).format(new Date(date));
  } catch {
    return "";
  }
}

export interface DateTimeFormat {
  /** IANA zone; the runtime's zone when omitted. */
  timeZone?: string;
  /** Tokens YYYY, MM, DD, e.g. "DD/MM/YYYY". */
  dateFormat?: string;
  /** Tokens HH, hh, mm, ss, a, e.g. "hh:mm a". */
  timeFormat?: string;
}

/**
 * Split a timestamp into its date and time strings, rendered with the user's saved formats in `timeZone`.
 */
export function formatDateTimeParts(
  date: Date,
  { timeZone, dateFormat = "DD/MM/YYYY", timeFormat = "HH:mm:ss" }: DateTimeFormat = {},
) {
  const wall = wallClock(date, timeZone);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hour = wall.hour;
  const tokens: Record<string, string | undefined> = {
    YYYY: String(wall.year),
    MM: pad(wall.month),
    DD: pad(wall.day),
    HH: pad(hour),
    hh: pad(hour % 12 || 12),
    mm: pad(wall.minute),
    ss: pad(wall.second),
    a: hour < 12 ? "AM" : "PM",
  };
  const fill = (format: string) => format.replace(/YYYY|MM|DD|HH|hh|mm|ss|a/g, (token) => tokens[token] ?? token);

  return { date: fill(dateFormat), time: fill(timeFormat) };
}

/** A date and time as a clock in some zone shows them (month 1-12). */
export interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** What `timeZone`'s clock reads at `instant` (the runtime's zone when omitted). */
export function wallClock(instant: Date, timeZone?: string): WallClock {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/**
 * The instant at which `timeZone`'s clock reads `wall`. A time that does not exist (the hour a clock skips) or that happens
 * twice (the hour it repeats) resolves to one of its neighbours, never to an invalid date.
 */
export function instantOf(wall: WallClock, timeZone?: string): Date {
  const asUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second);
  const offsetAt = (time: number) => {
    const at = wallClock(new Date(time), timeZone);
    return Date.UTC(at.year, at.month - 1, at.day, at.hour, at.minute, at.second) - time;
  };
  // Correct the guess by the zone's offset at the guess, then once more: the offset differs across a DST change.
  const first = asUtc - offsetAt(asUtc);
  return new Date(asUtc - offsetAt(first));
}
