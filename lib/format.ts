// All formatting in one place. Dates are shown in UTC to match how the mock
// API buckets them, so a "Nov 3" bar and a "Nov 3" table row always agree.

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const integer = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const dateTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export const formatCurrency = (n: number) => currency.format(n);
export const formatCompactCurrency = (n: number) => compactCurrency.format(n);
export const formatNumber = (n: number) => integer.format(n);
export const formatChange = (fraction: number) => percent.format(fraction);
export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatShortDate = (iso: string) => shortDate.format(new Date(iso));
export const formatDateTime = (iso: string) => `${dateTime.format(new Date(iso))} UTC`;
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
