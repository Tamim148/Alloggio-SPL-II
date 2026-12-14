// Stays are YYYY-MM-DD strings: they sort correctly and have no time zone.
// Shared with the client, so keep it free of Node-only code.

const DAY = 24 * 60 * 60 * 1000;

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

export const addDays = (date, days) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

export const countNights = (checkIn, checkOut) =>
  Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / DAY);

export const listNights = (checkIn, checkOut) =>
  Array.from({ length: countNights(checkIn, checkOut) }, (_, i) => addDays(checkIn, i));
