import sql from "../config/db.js";
import { isStillReferenced } from "./dbErrors.js";
import { releaseLockers } from "./gymMembers.js";
import { RequestError } from "./requestError.js";

/** Borra una cuenta con su ficha. No depende de los ON DELETE de cada base. */
const removeAccount = async (tx, userId) => {
  await releaseLockers(tx, userId);
  const profiles = tx`(SELECT id FROM clients_profile WHERE user_id = ${userId})`;
  await tx`DELETE FROM client_lockers WHERE client_id IN ${profiles}`;
  await tx`DELETE FROM client_memberships WHERE client_id IN ${profiles}`;
  await tx`DELETE FROM client_routines WHERE client_id IN ${profiles}`;
  await tx`DELETE FROM clients_profile WHERE user_id = ${userId}`;

  // Un ejercicio sin dueño ni gym es del catálogo global: los privados se borran con la cuenta
  await tx`DELETE FROM exercises WHERE created_by = ${userId} AND gym_id IS NULL`;
  await tx`UPDATE exercises SET created_by = NULL WHERE created_by = ${userId}`;
  await tx`DELETE FROM users WHERE id = ${userId}`;
};

const hasHistory = async (tx, userId) => {
  const [{ found }] = await tx`
    SELECT EXISTS (SELECT 1 FROM routines WHERE trainer_id = ${userId})
      OR EXISTS (SELECT 1 FROM posts WHERE author_id = ${userId})
      OR EXISTS (SELECT 1 FROM exercise_progress ep JOIN clients_profile cp ON cp.id = ep.client_id WHERE cp.user_id = ${userId})
      OR EXISTS (SELECT 1 FROM attendance a JOIN clients_profile cp ON cp.id = a.client_id WHERE cp.user_id = ${userId})
      AS found
  `;
  return found;
};

/**
 * Borra la cuenta que devuelve `findUser(tx)` si no tiene rutinas, noticias, progreso ni asistencia.
 * Lanza RequestError 404 si no existe y 409 si tiene historial.
 */
export const deleteAccount = async (findUser, { notFound, inUse }) => {
  try {
    await sql.begin(async (tx) => {
      const [user] = await findUser(tx);
      if (!user) throw new RequestError(404, notFound);
      if (await hasHistory(tx, user.id)) throw new RequestError(409, inUse);
      await removeAccount(tx, user.id);
    });
  } catch (error) {
    throw isStillReferenced(error) ? new RequestError(409, inUse) : error;
  }
};
