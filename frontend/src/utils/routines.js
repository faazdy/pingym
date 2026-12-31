import { formatWeight } from "./format";

/** El creador se guarda en trainer_id, también cuando es un cliente. */
export const isOwnRoutine = (routine, user) => routine.trainer_id === user?.id;

/** "Empuje y tirón · Carlos"; el entrenador solo aparece en rutinas de otra persona. */
export const describeRoutine = (routine, user) => {
  const author = isOwnRoutine(routine, user) ? null : routine.trainer_name;
  return [routine.description, author].filter(Boolean).join(" · ") || "Sin descripción";
};

/** "3 × 10 · 40 kg": lo que la rutina pide para un ejercicio. */
export const formatTarget = ({ sets, reps, suggested_weight: weight }) => {
  const volume = sets && reps ? `${sets} × ${reps}` : (sets && `${sets} series`) || (reps && `${reps} reps`);
  return [volume, Number(weight) > 0 && formatWeight(weight)].filter(Boolean).join(" · ") || "Sin objetivo";
};
