import { countNights } from "@shared/services/dates.js";

const number = new Intl.NumberFormat("en-BD");
const shortDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

export const taka = (amount) => `Tk ${number.format(amount)}`;
export const formatDay = (date) => shortDate.format(new Date(date)); // a YYYY-MM-DD stay date
export const formatDayMonth = (date) => dayMonth.format(new Date(date));
export const formatMonth = (timestamp) => monthYear.format(new Date(timestamp));
export const plural = (count, one, many = `${one}s`) => `${number.format(count)} ${count === 1 ? one : many}`;

const parts = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** A stay date in pieces for the big date fields. The year shows only when it is not this year's. */
export function dateParts(date) {
  const p = Object.fromEntries(parts.formatToParts(new Date(date)).map(({ type, value }) => [type, value]));
  const thisYear = String(new Date().getFullYear());
  return { day: p.day, month: p.year === thisYear ? p.month : `${p.month} ${p.year}`, weekday: p.weekday };
}

/** "Today", "Tomorrow", "In 12 days": how far off a stay date is. */
export function untilText(date, from) {
  const days = countNights(from, date);
  return days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}
