const LOCALE = "es-ES";

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const formatDate = (value, options) =>
  new Date(value).toLocaleDateString(LOCALE, options).replace(",", "");

/** "30 dic" */
export const formatShortDate = (value) => formatDate(value, { day: "numeric", month: "short" });

/** "Miércoles 30 dic"; añade el año si no es el actual. */
export const formatWeekdayDate = (value) => {
  const isThisYear = new Date(value).getFullYear() === new Date().getFullYear();
  const year = isThisYear ? {} : { year: "numeric" };
  return capitalize(formatDate(value, { weekday: "long", day: "numeric", month: "short", ...year }));
};

/** "Miércoles 30 de diciembre" */
export const formatLongDate = (value) =>
  capitalize(formatDate(value, { weekday: "long", day: "numeric", month: "long" }));

/** "20 dic 2026" en la zona horaria local. */
export const formatFullDate = (value) => formatDate(value, { day: "numeric", month: "short", year: "numeric" });

/** "20 dic 2026" para columnas DATE, que no tienen hora y llegan como medianoche UTC. */
export const formatCalendarDate = (value) =>
  formatDate(value, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const pad = (number) => String(number).padStart(2, "0");

/** "2026-12-30" en la zona horaria local, para los campos de fecha. */
export const toDateInput = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Suma días a una fecha de calendario ("2026-12-30"), sin horas de por medio. */
export const addCalendarDays = (calendarDate, days) => {
  const date = new Date(calendarDate);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/** "7:05" */
export const formatTime = (value) =>
  new Date(value).toLocaleTimeString(LOCALE, { hour: "numeric", minute: "2-digit" });

export const isSameDay = (one, other) =>
  new Date(one).toDateString() === new Date(other).toDateString();

export const isToday = (value) => Boolean(value) && isSameDay(value, new Date());

/** "62,5 kg". La API envía el peso como texto. */
export const formatWeight = (weight) =>
  `${Number(weight).toLocaleString(LOCALE, { maximumFractionDigits: 2 })} kg`;

/** "62,5 kg × 8", "62,5 kg" o "18 reps". Un peso o unas reps en 0 cuentan como sin dato. */
export const formatResult = ({ weight, reps }) => {
  const hasWeight = Number(weight) > 0;
  const hasReps = Number(reps) > 0;
  if (hasWeight && hasReps) return `${formatWeight(weight)} × ${reps}`;
  if (hasWeight) return formatWeight(weight);
  return hasReps ? `${reps} reps` : "Sin peso ni reps";
};

export const pluralize = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`;

/** "Marta Cliente Ruiz" → "MC" */
export const getInitials = (fullName) =>
  (fullName ?? "").trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join("");

export const firstName = (fullName) => (fullName ?? "").trim().split(/\s+/)[0];

/** Texto comparable en búsquedas: sin tildes ni mayúsculas. */
export const normalizeText = (text) =>
  (text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** true si alguno de los textos contiene lo buscado. */
export const matchesSearch = (search, ...texts) =>
  texts.some((text) => normalizeText(text).includes(normalizeText(search).trim()));
