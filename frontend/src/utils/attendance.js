/** Días del mes (1-31) con al menos una entrada registrada. */
export const getVisitDays = (attendance, year, month) => {
  const dates = attendance.map((entry) => new Date(entry.check_in));
  const inMonth = dates.filter((date) => date.getFullYear() === year && date.getMonth() === month);
  return new Set(inMonth.map((date) => date.getDate()));
};
