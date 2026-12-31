export const MUSCLE_GROUPS = [
  "Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps",
  "Piernas", "Gemelos", "Abdomen", "Funcional", "Cardio",
];

const NO_GROUP = "Sin grupo";

/** [{ name, exercises }] en el orden de MUSCLE_GROUPS; los demás grupos van al final. */
export const groupByMuscle = (exercises) => {
  const groups = new Map(MUSCLE_GROUPS.map((name) => [name, []]));
  for (const exercise of exercises) {
    const name = exercise.muscle_group || NO_GROUP;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(exercise);
  }
  return [...groups]
    .filter(([, items]) => items.length > 0)
    .map(([name, items]) => ({ name, exercises: items }));
};
