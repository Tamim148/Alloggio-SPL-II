const number = new Intl.NumberFormat("en-BD");
const shortDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });

export const taka = (amount) => `Tk ${number.format(amount)}`;
export const formatDay = (date) => shortDate.format(new Date(date)); // a YYYY-MM-DD stay date
export const formatDayMonth = (date) => dayMonth.format(new Date(date));
export const formatMonth = (timestamp) => monthYear.format(new Date(timestamp));
export const plural = (count, one, many = `${one}s`) => `${number.format(count)} ${count === 1 ? one : many}`;
