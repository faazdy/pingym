// Consecuencias de sacar a una persona de un gym o de borrar el gym entero.
// Todas las funciones reciben la transacción (tx) de quien las llama.

/** Deja libres los casilleros que tiene ahora la persona. */
export const releaseLockers = async (tx, userId) => {
  const released = await tx`
    UPDATE client_lockers cl SET end_date = CURRENT_DATE
    FROM clients_profile cp
    WHERE cp.id = cl.client_id AND cp.user_id = ${userId} AND cl.end_date IS NULL
    RETURNING cl.locker_id
  `;
  if (released.length === 0) return;
  await tx`
    UPDATE lockers SET status = 'available'
    WHERE id IN ${tx(released.map((row) => row.locker_id))}
  `;
};

/** Un cliente deja de serlo: devuelve casillero, plan y rutinas asignadas. Conserva lo que creó y su progreso. */
export const closeClientMembership = async (tx, { id: userId, gym_id: gymId }, newGymId) => {
  await releaseLockers(tx, userId);
  await tx`
    UPDATE client_memberships cm SET status = 'expired'
    FROM clients_profile cp
    WHERE cp.id = cm.client_id AND cp.user_id = ${userId} AND cm.status = 'active'
  `;
  // Una rutina suya que usan otros clientes se queda en el gym y deja de ser suya
  await tx`
    UPDATE routines r SET trainer_id = NULL
    WHERE r.trainer_id = ${userId} AND r.gym_id = ${gymId} AND EXISTS (
      SELECT 1 FROM client_routines cr
      JOIN clients_profile cp ON cp.id = cr.client_id
      WHERE cr.routine_id = r.id AND cp.user_id IS DISTINCT FROM ${userId}
    )
  `;
  await tx`
    DELETE FROM client_routines cr
    USING clients_profile cp, routines r
    WHERE cp.id = cr.client_id AND cp.user_id = ${userId}
      AND r.id = cr.routine_id AND r.gym_id = ${gymId} AND r.trainer_id IS DISTINCT FROM ${userId}
  `;
  if (newGymId === gymId) return;

  await tx`
    UPDATE routines SET gym_id = ${newGymId}
    WHERE trainer_id = ${userId} AND gym_id = ${gymId}
  `;
  // Ser el autor permite editar: sus ejercicios quedan en el gym y pierde ese permiso
  await tx`UPDATE exercises SET created_by = NULL WHERE created_by = ${userId} AND gym_id = ${gymId}`;
};

/** Alguien deja el equipo: lo que creó es del gym y ya no lo puede editar. */
export const closeStaffMembership = async (tx, { id: userId, gym_id: gymId }) => {
  await tx`UPDATE routines SET trainer_id = NULL WHERE trainer_id = ${userId} AND gym_id = ${gymId}`;
  await tx`UPDATE exercises SET created_by = NULL WHERE created_by = ${userId} AND gym_id = ${gymId}`;
};

/** Borra el gym con su gente y todos sus datos. No depende de los ON DELETE de cada base. */
export const deleteGymData = async (tx, gymId) => {
  // Un superadmin vinculado a mano al gym conserva su cuenta
  await tx`UPDATE users SET gym_id = NULL WHERE gym_id = ${gymId} AND role = 'superadmin'`;
  // Sin este bloqueo, a quien sale del gym en este momento se le borraría el historial
  await tx`SELECT id FROM users WHERE gym_id = ${gymId} ORDER BY id FOR UPDATE`;

  const members = tx`(SELECT id FROM users WHERE gym_id = ${gymId})`;
  const profiles = tx`(SELECT id FROM clients_profile WHERE gym_id = ${gymId} OR user_id IN ${members})`;
  const routines = tx`(
    SELECT id FROM routines
    WHERE gym_id = ${gymId} OR (gym_id IS NULL AND trainer_id IN ${members})
  )`;
  const exercises = tx`(
    SELECT id FROM exercises
    WHERE gym_id = ${gymId} OR (gym_id IS NULL AND created_by IN ${members})
  )`;

  await tx`DELETE FROM attendance WHERE gym_id = ${gymId} OR client_id IN ${profiles}`;
  await tx`DELETE FROM posts WHERE gym_id = ${gymId}`;
  await tx`DELETE FROM exercise_progress WHERE client_id IN ${profiles}`;
  await tx`DELETE FROM client_routines WHERE client_id IN ${profiles} OR routine_id IN ${routines}`;
  await tx`DELETE FROM routine_exercises WHERE routine_id IN ${routines}`;
  await tx`DELETE FROM routines WHERE id IN ${routines}`;
  await tx`
    DELETE FROM client_lockers
    WHERE client_id IN ${profiles} OR locker_id IN (SELECT id FROM lockers WHERE gym_id = ${gymId})
  `;
  await tx`DELETE FROM lockers WHERE gym_id = ${gymId}`;
  await tx`
    DELETE FROM client_memberships
    WHERE client_id IN ${profiles} OR membership_id IN (SELECT id FROM memberships WHERE gym_id = ${gymId})
  `;
  await tx`DELETE FROM memberships WHERE gym_id = ${gymId}`;

  // Un ejercicio que alguien de fuera sigue usando no se borra: pasa al gym de esa rutina o a esa persona
  await tx`
    UPDATE exercises e
    SET gym_id = used.gym_id, created_by = CASE WHEN used.gym_id IS NULL THEN used.user_id END
    FROM (
      SELECT DISTINCT ON (exercise_id) exercise_id, gym_id, user_id
      FROM (
        SELECT re.exercise_id, r.gym_id, r.trainer_id AS user_id
        FROM routine_exercises re JOIN routines r ON r.id = re.routine_id
        UNION ALL
        SELECT ep.exercise_id, NULL, cp.user_id
        FROM exercise_progress ep JOIN clients_profile cp ON cp.id = ep.client_id
      ) uses
      ORDER BY exercise_id, gym_id NULLS LAST, user_id
    ) used
    WHERE used.exercise_id = e.id AND e.id IN ${exercises}
  `;
  await tx`DELETE FROM exercises WHERE id IN ${exercises}`;

  // Lo que su gente publicó cuando estaba en otro gym se queda allí, sin autor
  await tx`UPDATE posts SET author_id = NULL WHERE author_id IN ${members}`;
  await tx`UPDATE routines SET trainer_id = NULL WHERE trainer_id IN ${members}`;
  await tx`UPDATE exercises SET created_by = NULL WHERE created_by IN ${members}`;
  await tx`DELETE FROM clients_profile WHERE id IN ${profiles}`;
  await tx`DELETE FROM users WHERE gym_id = ${gymId}`;
  await tx`DELETE FROM gyms WHERE id = ${gymId}`;
};
