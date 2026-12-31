import sql from "../config/db.js";
import { isUuid } from "./isUuid.js";

// Admin o trainer del gym indicado. Un gym_id nulo nunca concede acceso.
export const isStaffOfGym = (user, gymId) =>
  ["admin", "trainer"].includes(user.role) &&
  user.gym_id != null &&
  user.gym_id === gymId;

// Acceso a los datos de un cliente: él mismo o el staff de su gym.
// Devuelve null si está permitido, o { status, message } si no.
export const getClientAccessError = async (user, clientId) => {
  if (user.client_profile_id && user.client_profile_id === clientId) return null;
  if (user.role === "client") {
    return { status: 403, message: "Solo puedes acceder a tus propios datos" };
  }

  const [client] = await sql`
    SELECT gym_id FROM clients_profile WHERE id = ${clientId}
  `;
  if (!client) return { status: 404, message: "Cliente no encontrado" };
  if (!isStaffOfGym(user, client.gym_id)) {
    return { status: 403, message: "Acceso denegado" };
  }
  return null;
};

// Ejercicios visibles (tabla con alias e): globales, propios o de su gym.
// En SQL un gym_id nulo nunca es igual a otro nulo.
export const visibleExercises = ({ id, gym_id }) => sql`(
  e.created_by = ${id}
  OR e.gym_id = ${gym_id ?? null}
  OR (e.created_by IS NULL AND e.gym_id IS NULL)
)`;

// true si todos los ids existen y el usuario los puede ver (admite repetidos)
export const canUseExercises = async (user, exerciseIds) => {
  if (!exerciseIds.every(isUuid)) return false;
  const unique = [...new Set(exerciseIds.map((id) => id.toLowerCase()))];
  const found = await sql`
    SELECT e.id FROM exercises e
    WHERE e.id IN ${sql(unique)} AND ${visibleExercises(user)}
  `;
  return found.length === unique.length;
};
