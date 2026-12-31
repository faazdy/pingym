import sql from "../config/db.js";
import { canUseExercises, getClientAccessError, isStaffOfGym } from "../utils/access.js";

// Puede editar o eliminar la rutina: staff del gym de la rutina o su creador.
const canEditRoutine = (user, routine) =>
  isStaffOfGym(user, routine.gym_id) || routine.trainer_id === user.id;

// El staff solo vincula rutinas y clientes de su propio gym.
const getAssignmentError = async (user, routineId, clientId) => {
  const [routine] = await sql`SELECT gym_id FROM routines WHERE id = ${routineId}`;
  if (!routine) return { status: 404, message: "Rutina no encontrada" };
  const [client] = await sql`SELECT gym_id FROM clients_profile WHERE id = ${clientId}`;
  if (!client) return { status: 404, message: "Cliente no encontrado" };
  if (!isStaffOfGym(user, routine.gym_id) || !isStaffOfGym(user, client.gym_id)) {
    return { status: 403, message: "Acceso denegado" };
  }
  return null;
};

const EXERCISE_NOT_FOUND = { message: "Ejercicio no encontrado" };

// Inserta todos los ejercicios en una sola consulta para no retener la conexión
const insertRoutineExercises = (db, routineId, items) => {
  const newRows = items.map(({ exercise_id, sets, reps, suggested_weight }) => ({
    routine_id: routineId,
    exercise_id,
    sets: sets ?? null,
    reps: reps ?? null,
    suggested_weight: suggested_weight ?? null,
  }));
  return db`INSERT INTO routine_exercises ${db(newRows)} RETURNING *`;
};

// Listar rutinas de un gym (admin o trainer del mismo gym)
export const getRoutinesByGym = async (req, res) => {
  try {
    const { gym_id } = req.params;
    if (req.user.gym_id !== gym_id) {
      return res.status(403).json({ message: "Acceso denegado" });
    }
    const result = await sql`
      SELECT r.*, u.name as trainer_name,
        (SELECT COUNT(DISTINCT client_id)::int FROM client_routines WHERE routine_id = r.id) AS assigned_count
      FROM routines r
      LEFT JOIN users u ON r.trainer_id = u.id
      WHERE r.gym_id = ${gym_id}
      ORDER BY r.created_at DESC
    `;
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Crear rutina (admin/trainer con gym, o usuario independiente con gym_id null)
export const createRoutine = async (req, res) => {
  try {
    const gym_id = req.user.gym_id ?? null;
    const { name, description, trainer_id, exercises } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Nombre de rutina es requerido" });
    }
    const effectiveTrainerId = gym_id ? (trainer_id || req.user.id) : req.user.id;

    // El trainer_id puede editar la rutina: solo el staff puede ceder ese permiso, y dentro de su gym
    if (effectiveTrainerId !== req.user.id) {
      const [trainer] = await sql`SELECT role, gym_id FROM users WHERE id = ${effectiveTrainerId}`;
      if (!isStaffOfGym(req.user, gym_id) || !trainer || !isStaffOfGym(trainer, gym_id)) {
        return res.status(403).json({ message: "Acceso denegado" });
      }
    }

    const items = Array.isArray(exercises) ? exercises : [];
    if (!(await canUseExercises(req.user, items.map((item) => item?.exercise_id)))) {
      return res.status(404).json(EXERCISE_NOT_FOUND);
    }

    // La rutina y sus ejercicios se guardan juntos o no se guarda nada
    const routine = await sql.begin(async (tx) => {
      const [created] = await tx`
        INSERT INTO routines (gym_id, name, description, trainer_id)
        VALUES (${gym_id}, ${name}, ${description || null}, ${effectiveTrainerId})
        RETURNING *
      `;
      if (items.length > 0) await insertRoutineExercises(tx, created.id, items);
      return created;
    });
    res.status(201).json(routine);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Ejercicios de una rutina (solo si puede ver la rutina)
export const getRoutineExercises = async (req, res) => {
  try {
    const { routine_id } = req.params;
    const routine = await sql`SELECT id, gym_id, trainer_id FROM routines WHERE id = ${routine_id}`;
    if (routine.length === 0) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    const r = routine[0];
    const canAccess =
      (r.gym_id && r.gym_id === req.user.gym_id) ||
      (req.user.client_profile_id && (await sql`SELECT 1 FROM client_routines WHERE routine_id = ${routine_id} AND client_id = ${req.user.client_profile_id}`).length > 0) ||
      (!r.gym_id && r.trainer_id === req.user.id);
    if (!canAccess) {
      return res.status(403).json({ message: "No puedes ver esta rutina" });
    }
    // last_*: último registro del propio cliente; con client_id nulo no hay coincidencias
    const result = await sql`
      SELECT re.*, e.name as exercise_name, e.muscle_group, e.description as exercise_description,
        last.id as last_progress_id, last.weight as last_weight, last.reps as last_reps, last.created_at as last_recorded_at
      FROM routine_exercises re
      JOIN exercises e ON re.exercise_id = e.id
      LEFT JOIN LATERAL (
        SELECT ep.id, ep.weight, ep.reps, ep.created_at
        FROM exercise_progress ep
        WHERE ep.client_id = ${req.user.client_profile_id ?? null} AND ep.exercise_id = re.exercise_id
        ORDER BY ep.created_at DESC, ep.id DESC
        LIMIT 1
      ) last ON TRUE
      WHERE re.routine_id = ${routine_id}
      ORDER BY re.sort_order
    `;
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Asignar rutina a cliente
export const assignRoutineToClient = async (req, res) => {
  try {
    const { client_id, routine_id } = req.body;
    if (!client_id || !routine_id) {
      return res.status(400).json({ message: "client_id y routine_id son requeridos" });
    }
    const accessError = await getAssignmentError(req.user, routine_id, client_id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }
    const existing = await sql`
      SELECT id FROM client_routines WHERE client_id = ${client_id} AND routine_id = ${routine_id}
    `;
    if (existing.length > 0) {
      return res.status(409).json({ message: "La rutina ya está asignada a este cliente" });
    }
    const result = await sql`
      INSERT INTO client_routines (client_id, routine_id)
      VALUES (${client_id}, ${routine_id})
      RETURNING *
    `;
    res.status(201).json(result[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Rutinas asignadas a un cliente
export const getClientRoutines = async (req, res) => {
  try {
    const { client_id } = req.params;
    const accessError = await getClientAccessError(req.user, client_id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }
    const result = await sql`
      SELECT cr.*, r.name as routine_name, r.description, u.name as trainer_name
      FROM client_routines cr
      JOIN routines r ON cr.routine_id = r.id
      LEFT JOIN users u ON r.trainer_id = u.id
      WHERE cr.client_id = ${client_id}
      ORDER BY cr.assigned_at DESC
    `;
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Mis rutinas: asignadas a mí o creadas por mí (usuario independiente o cliente)
export const getMyRoutines = async (req, res) => {
  try {
    const profileId = req.user.client_profile_id;
    if (!profileId) {
      return res.json([]);
    }
    const result = await sql`
      SELECT r.*, u.name as trainer_name, cr.assigned_at
      FROM routines r
      LEFT JOIN users u ON r.trainer_id = u.id
      LEFT JOIN client_routines cr ON cr.routine_id = r.id AND cr.client_id = ${profileId}
      WHERE r.trainer_id = ${req.user.id}        -- ← rutinas creadas por el usuario (con o sin gym)
        OR cr.client_id = ${profileId}           -- ← rutinas asignadas por el trainer
      ORDER BY r.created_at DESC
    `;
    const seen = new Set();
    const unique = result.filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
    res.json(unique);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Agregar ejercicio a una rutina existente
export const addExerciseToRoutine = async (req, res) => {
  try {
    const { routine_id } = req.params;
    const { exercise_id } = req.body;

    if (!exercise_id) {
      return res.status(400).json({ message: "exercise_id es requerido" });
    }

    const routine = await sql`SELECT gym_id, trainer_id FROM routines WHERE id = ${routine_id}`;
    if (routine.length === 0) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    if (!canEditRoutine(req.user, routine[0])) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    if (!(await canUseExercises(req.user, [exercise_id]))) {
      return res.status(404).json(EXERCISE_NOT_FOUND);
    }

    const [created] = await insertRoutineExercises(sql, routine_id, [req.body]);
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar ejercicio de una rutina
export const removeExerciseFromRoutine = async (req, res) => {
  try {
    const { routine_id, exercise_id } = req.params;

    const routine = await sql`SELECT gym_id, trainer_id FROM routines WHERE id = ${routine_id}`;
    if (routine.length === 0) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    if (!canEditRoutine(req.user, routine[0])) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    const result = await sql`
      DELETE FROM routine_exercises
      WHERE routine_id = ${routine_id} AND id = ${exercise_id}
      RETURNING id
    `;

    if (result.length === 0) {
      return res.status(404).json({ message: "Ejercicio no encontrado" });
    }

    res.json({ message: "Ejercicio eliminado" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Cambiar nombre y descripción (staff del gym o su creador)
export const updateRoutine = async (req, res) => {
  try {
    const { routine_id } = req.params;
    const { name, description } = req.body ?? {};
    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Nombre de rutina es requerido" });
    }
    if (description != null && typeof description !== "string") {
      return res.status(400).json({ message: "La descripción debe ser texto" });
    }

    const [routine] = await sql`SELECT gym_id, trainer_id FROM routines WHERE id = ${routine_id}`;
    if (!routine) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    if (!canEditRoutine(req.user, routine)) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    const [updated] = await sql`
      UPDATE routines SET name = ${name.trim()}, description = ${description || null}
      WHERE id = ${routine_id}
      RETURNING *
    `;
    // Otra petición pudo borrarla después de la comprobación
    if (!updated) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Eliminar rutina. El staff del gym también quita sus asignaciones;
// su creador solo puede eliminarla si no está asignada.
export const deleteRoutine = async (req, res) => {
  try {
    const { routine_id } = req.params;
    const [routine] = await sql`SELECT gym_id, trainer_id FROM routines WHERE id = ${routine_id}`;
    if (!routine) {
      return res.status(404).json({ message: "Rutina no encontrada" });
    }
    if (!canEditRoutine(req.user, routine)) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    const deleted = await sql.begin(async (tx) => {
      // El bloqueo impide que se asigne entre la comprobación y el borrado
      await tx`SELECT id FROM routines WHERE id = ${routine_id} FOR UPDATE`;
      if (isStaffOfGym(req.user, routine.gym_id)) {
        await tx`DELETE FROM client_routines WHERE routine_id = ${routine_id}`;
      } else {
        const assignments = await tx`SELECT id FROM client_routines WHERE routine_id = ${routine_id} LIMIT 1`;
        if (assignments.length > 0) return false;
      }
      await tx`DELETE FROM routines WHERE id = ${routine_id}`;
      return true;
    });
    if (!deleted) {
      return res.status(409).json({
        message: "La rutina está asignada a un cliente. Solo el personal del gym puede eliminarla",
      });
    }
    res.json({ message: "Rutina eliminada" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Desasignar rutina de un cliente
export const unassignRoutineFromClient = async (req, res) => {
  try {
    const { client_id, routine_id } = req.body;
    if (!client_id || !routine_id) {
      return res.status(400).json({ message: "client_id y routine_id son requeridos" });
    }

    const accessError = await getAssignmentError(req.user, routine_id, client_id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }

    const result = await sql`
      DELETE FROM client_routines
      WHERE client_id = ${client_id} AND routine_id = ${routine_id}
      RETURNING id
    `;

    if (result.length === 0) {
      return res.status(404).json({ message: "Asignación no encontrada" });
    }

    res.json({ message: "Rutina desasignada correctamente" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};