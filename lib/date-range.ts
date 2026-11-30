// Date-range helpers shared by the client (labels, URL state) and the mock API
// (resolving a preset into concrete bounds). All math is done in UTC days so
// the server and the browser agree on what "last 30 days" means.

export const RANGE_PRESETS = ["7d", "30d", "90d", "12m", "all", "custom"] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const RANGE_LABELS: Record<RangePreset, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
  all: "All time",
  custom: "Custom range",
};

export const DAY_MS = 86_400_000;

const PRESET_DAYS: Partial<Record<RangePreset, number>> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
};

/** A half-open interval [from, to) in epoch ms. `null` means unbounded. */
export type ResolvedRange = { from: number | null; to: number | null };

export function startOfUtcDay(date: Date | number): number {
  const d = new Date(date);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function toDayString(date: Date | number): string {
  return new Date(date).toISOString().slice(0, 10);
}

const DAY_STRING = /^\d{4}-\d{2}-\d{2}$/;

export function parseDayString(value: string | null | undefined): number | null {
  if (!value || !DAY_STRING.test(value)) return null;
  const ms = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * Turns a preset (or a custom from/to pair of yyyy-MM-dd strings, both
 * inclusive) into a half-open [from, to) interval relative to `now`.
 * Presets include today, so "7d" means today plus the previous 6 days.
 */
export function resolveRange(
  preset: RangePreset,
  from: string | null | undefined,
  to: string | null | undefined,
  now: Date | number = Date.now(),
): ResolvedRange {
  const endOfToday = startOfUtcDay(now) + DAY_MS;

  if (preset === "all") return { from: null, to: null };

  if (preset === "custom") {
    const start = parseDayString(from);
    const end = parseDayString(to);
    return {
      from: start,
      to: end === null ? null : end + DAY_MS,
    };
  }

  const days = PRESET_DAYS[preset]!;
  return { from: endOfToday - days * DAY_MS, to: endOfToday };
}

/** The interval of the same length immediately before `range`. */
export function previousRange(range: { from: number; to: number }) {
  const length = range.to - range.from;
  return { from: range.from - length, to: range.from };
}
