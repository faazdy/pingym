import sql from "../config/db.js";
import { canUseExercises, getClientAccessError } from "../utils/access.js";
import { isUuid } from "../utils/isUuid.js";
import { getProgressValuesError } from "../utils/progressValues.js";
// progress.controller

// Registrar peso y reps por ejercicio (staff: clientes de su gym; cliente: solo el propio)
export const recordProgress = async (req, res) => {
  try {
    const { client_id, exercise_id, weight, reps } = req.body;
    if (!client_id || !exercise_id) {
      return res.status(400).json({ message: "client_id y exercise_id son requeridos" });
    }
    const valuesError = getProgressValuesError({ weight, reps });
    if (valuesError) {
      return res.status(400).json({ message: valuesError });
    }
    const accessError = await getClientAccessError(req.user, client_id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }

    if (!(await canUseExercises(req.user, [exercise_id]))) {
      return res.status(404).json({ message: "Ejercicio no encontrado" });
    }

    const result = await sql`
      INSERT INTO exercise_progress (client_id, exercise_id, weight, reps)
      VALUES (${client_id}, ${exercise_id}, ${weight ?? null}, ${reps ?? null})
      RETURNING *
    `;
    res.status(201).json(result[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const RECORD_NOT_FOUND = { status: 404, message: "Registro no encontrado" };

// El acceso a un registro es el acceso a los datos de su cliente
const getRecordAccessError = async (user, recordId) => {
  if (!isUuid(recordId)) return RECORD_NOT_FOUND;
  const [record] = await sql`SELECT client_id FROM exercise_progress WHERE id = ${recordId}`;
  if (!record) return RECORD_NOT_FOUND;
  return getClientAccessError(user, record.client_id);
};

// Corregir un registro: el campo que no se envía se conserva
export const updateProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const { weight, reps } = req.body ?? {};
    const valuesError = getProgressValuesError({ weight, reps });
    if (valuesError) {
      return res.status(400).json({ message: valuesError });
    }
    const accessError = await getRecordAccessError(req.user, id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }

    const [updated] = await sql`
      UPDATE exercise_progress
      SET weight = COALESCE(${weight ?? null}, weight), reps = COALESCE(${reps ?? null}, reps)
      WHERE id = ${id}
      RETURNING *
    `;
    if (!updated) {
      return res.status(404).json({ message: RECORD_NOT_FOUND.message });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteProgress = async (req, res) => {
  try {
    const { id } = req.params;
    const accessError = await getRecordAccessError(req.user, id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }

    await sql`DELETE FROM exercise_progress WHERE id = ${id}`;
    res.json({ message: "Registro eliminado" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Historial de progreso de un cliente (opcional: filtrar por exercise_id)
export const getClientProgress = async (req, res) => {
  try {
    const { client_id } = req.params;
    const { exercise_id } = req.query;

    const accessError = await getClientAccessError(req.user, client_id);
    if (accessError) {
      return res.status(accessError.status).json({ message: accessError.message });
    }

    if (exercise_id) {
      const result = await sql`
        SELECT ep.*, e.name as exercise_name, e.muscle_group
        FROM exercise_progress ep
        JOIN exercises e ON ep.exercise_id = e.id
        WHERE ep.client_id = ${client_id} AND ep.exercise_id = ${exercise_id}
        ORDER BY ep.created_at DESC
      `;
      return res.json(result);
    }

    const result = await sql`
      SELECT ep.*, e.name as exercise_name, e.muscle_group
      FROM exercise_progress ep
      JOIN exercises e ON ep.exercise_id = e.id
      WHERE ep.client_id = ${client_id}
      ORDER BY ep.created_at DESC
    `;
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
