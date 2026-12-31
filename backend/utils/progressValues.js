// Máximo de una columna INT en PostgreSQL
const MAX_INT = 2_147_483_647;

const isSent = (value) => value !== undefined && value !== null;
const isValidWeight = (value) => Number.isFinite(value) && value >= 0;
const isValidReps = (value) => Number.isInteger(value) && value >= 0 && value <= MAX_INT;

// Devuelve el mensaje de error, o null si los valores son válidos. null equivale a no enviado.
export const getProgressValuesError = ({ weight, reps }) => {
  if (!isSent(weight) && !isSent(reps)) return "Indica al menos weight o reps";
  if (isSent(weight) && !isValidWeight(weight)) return "weight debe ser un número mayor o igual a 0";
  if (isSent(reps) && !isValidReps(reps)) return "reps debe ser un número entero mayor o igual a 0";
  return null;
};
