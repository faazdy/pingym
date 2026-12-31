const hasWeight = (record) => Number(record.weight) > 0;

/**
 * Resume los registros de un ejercicio, del más reciente al más antiguo.
 * Se compara el peso; si el ejercicio nunca lo usa (flexiones), las repeticiones.
 */
export const summarizeRecords = (records) => {
  const metric = records.some(hasWeight) ? "weight" : "reps";
  const measured = records.filter((record) => Number(record[metric]) > 0);
  const values = measured.map((record) => Number(record[metric])).reverse();
  return {
    exerciseId: records[0].exercise_id,
    name: records[0].exercise_name,
    muscleGroup: records[0].muscle_group,
    count: records.length,
    latest: records[0],
    metric,
    measured, // registros con dato, del más reciente al más antiguo
    values, // los mismos valores en orden cronológico
    change: values.length > 1 ? values.at(-1) - values[0] : 0,
  };
};

/** Un resumen por ejercicio, con el registrado más recientemente primero. */
export const summarizeByExercise = (records) => {
  const byExercise = new Map();
  for (const record of records) {
    if (!byExercise.has(record.exercise_id)) byExercise.set(record.exercise_id, []);
    byExercise.get(record.exercise_id).push(record);
  }
  return [...byExercise.values()].map(summarizeRecords);
};
