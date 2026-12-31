const DAY_MS = 24 * 60 * 60 * 1000;
const toCalendarDate = (date) => date.toISOString().slice(0, 10);

/** true si es una fecha real en formato YYYY-MM-DD ("2026-02-31" no lo es). */
export const isCalendarDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && toCalendarDate(date) === value;
};

export const today = () => toCalendarDate(new Date());

/** El servidor usa UTC: en los países que van por delante ya puede ser el día siguiente. */
export const latestToday = () => toCalendarDate(new Date(Date.now() + DAY_MS));

export const addDays = (calendarDate, days) =>
  toCalendarDate(new Date(new Date(calendarDate).getTime() + days * DAY_MS));
