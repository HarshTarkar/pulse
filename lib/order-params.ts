// The single source of truth for URL state.
//
// The same parser definitions are used:
//   - in the browser, by `useQueryStates` (nuqs) to read/write the address bar
//   - in the browser, by `createSerializer` to build the API request URL
//   - on the server, by `createLoader` to parse the API request
// So the address bar, the fetch URL and the API can never disagree.

import {
  createLoader,
  createParser,
  createSerializer,
  parseAsArrayOf,
  parseAsFloat,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { RANGE_PRESETS } from "./date-range";
import { ORDER_STATUSES } from "./types";

export const SORT_KEYS = ["createdAt", "id", "customerName", "total", "status"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortState = { key: SortKey; desc: boolean };

/** Serialises sort state as `total.desc` / `customerName.asc`. */
export const parseAsSort = createParser<SortState>({
  parse(value) {
    const [key, dir] = value.split(".");
    if (!(SORT_KEYS as readonly string[]).includes(key)) return null;
    if (dir !== "asc" && dir !== "desc") return null;
    return { key: key as SortKey, desc: dir === "desc" };
  },
  serialize: (s) => `${s.key}.${s.desc ? "desc" : "asc"}`,
  eq: (a, b) => a.key === b.key && a.desc === b.desc,
});

export const DEFAULT_SORT: SortState = { key: "createdAt", desc: true };

/** Date range params, shared by the Overview and Orders pages. */
export const rangeParsers = {
  range: parseAsStringLiteral(RANGE_PRESETS),
  from: parseAsString, // yyyy-MM-dd, only used with range=custom
  to: parseAsString,
};

export const orderParsers = {
  q: parseAsString.withDefault(""),
  status: parseAsArrayOf(parseAsStringLiteral(ORDER_STATUSES)).withDefault([]),
  ...rangeParsers,
  range: rangeParsers.range.withDefault("all"),
  min: parseAsFloat,
  max: parseAsFloat,
  sort: parseAsSort.withDefault(DEFAULT_SORT),
};

export const overviewParsers = {
  ...rangeParsers,
  range: rangeParsers.range.withDefault("30d"),
};

export const loadOrderParams = createLoader(orderParsers);
export const loadOverviewParams = createLoader(overviewParsers);

// `clearOnDefault` (nuqs' default) keeps default values out of the URL,
// so links stay short and the query key for "no filters" is stable.
export const serializeOrderParams = createSerializer(orderParsers);
export const serializeOverviewParams = createSerializer(overviewParsers);
