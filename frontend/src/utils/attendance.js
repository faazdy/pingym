/** Día o semana (de lunes a domingo) que contiene la fecha, en hora local. `end` no está incluido. */
export const getPeriod = (date, unit) => {
  const [year, month, day] = [date.getFullYear(), date.getMonth(), date.getDate()];
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return unit === "week"
    ? { start: new Date(year, month, day - daysSinceMonday), end: new Date(year, month, day - daysSinceMonday + 7) }
    : { start: new Date(year, month, day), end: new Date(year, month, day + 1) };
};

/** Parámetros con los que la API filtra la asistencia. */
export const toRangeParams = ({ start, end }) => ({ from: start.toISOString(), to: end.toISOString() });

/** Días del mes (1-31) con al menos una entrada registrada. */
export const getVisitDays = (attendance, year, month) => {
  const dates = attendance.map((entry) => new Date(entry.check_in));
  const inMonth = dates.filter((date) => date.getFullYear() === year && date.getMonth() === month);
  return new Set(inMonth.map((date) => date.getDate()));
};
