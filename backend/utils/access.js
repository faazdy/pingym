import sql from "../config/db.js";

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
