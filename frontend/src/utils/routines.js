/** El creador se guarda en trainer_id, también cuando es un cliente. */
export const isOwnRoutine = (routine, user) => routine.trainer_id === user?.id;

/** "Empuje y tirón · Carlos"; el entrenador solo aparece en rutinas de otra persona. */
export const describeRoutine = (routine, user) => {
  const author = isOwnRoutine(routine, user) ? null : routine.trainer_name;
  return [routine.description, author].filter(Boolean).join(" · ") || "Sin descripción";
};
