/** Coloca cada valor en porcentajes del área (x: 0-100, y: 0 arriba y 100 abajo). */
export const toChartPoints = (values, times = values.map((_, index) => index)) => {
  const minValue = Math.min(...values);
  const minTime = Math.min(...times);
  const valueRange = Math.max(...values) - minValue;
  const timeRange = Math.max(...times) - minTime;
  return values.map((value, index) => ({
    x: timeRange ? ((times[index] - minTime) / timeRange) * 100 : 50,
    y: valueRange ? 100 - ((value - minValue) / valueRange) * 100 : 50,
  }));
};
