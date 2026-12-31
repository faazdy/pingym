import sql from "../config/db.js";
import { isStaffOfGym } from "../utils/access.js";
import { parseAccount } from "../utils/account.js";
import { isDuplicate, isStillReferenced } from "../utils/dbErrors.js";

// Obtener todos los clientes de un gym (admin o trainer del mismo gym)
export const getClients = async (req, res) => {
  try {
    const { gym_id } = req.params;
    if (req.user.gym_id !== gym_id) {
      return res.status(403).json({ message: "Acceso denegado" });
    }

    const result = await sql`
      SELECT 
        cp.*,
        u.name,
        u.email,
        current.status AS membership_status,
        current.end_date AS membership_end_date,
        current.name AS membership_name,
        current.duration_days AS membership_duration_days,
        current.end_date - CURRENT_DATE AS days_remaining,
        (
          SELECT l.locker_number FROM client_lockers cl
          JOIN lockers l ON l.id = cl.locker_id
          WHERE cl.client_id = cp.id AND cl.end_date IS NULL
          LIMIT 1
        ) AS locker_number,
        (SELECT COUNT(*)::int FROM exercise_progress WHERE client_id = cp.id) AS progress_count
      FROM clients_profile cp
      JOIN users u ON cp.user_id = u.id
      LEFT JOIN LATERAL (
        SELECT cm.status, cm.end_date, m.name, m.duration_days
        FROM client_memberships cm
        JOIN memberships m ON m.id = cm.membership_id
        WHERE cm.client_id = cp.id AND cm.status = 'active' AND cm.end_date >= CURRENT_DATE
        ORDER BY cm.end_date DESC
        LIMIT 1
      ) current ON TRUE
      WHERE cp.gym_id = ${gym_id}
      ORDER BY cp.created_at DESC
    `;

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Obtener un cliente por id (admin/trainer mismo gym, o cliente solo el propio)
export const getClientById = async (req, res) => {
  try {
    const { id_client } = req.params;
    if (req.user.role === "client" && req.user.client_profile_id !== id_client) {
      return res.status(403).json({ message: "Solo puedes ver tu propio perfil" });
    }
    const result = await sql`
      SELECT cp.*, u.name, u.email 
      FROM clients_profile cp
      JOIN users u ON cp.user_id = u.id
      WHERE cp.id = ${id_client}
    `;
    if (result.length === 0) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }
    const row = result[0];
    if (req.user.role !== "client" && !isStaffOfGym(req.user, row.gym_id)) {
      return res.status(403).json({ message: "Acceso denegado" });
    }
    res.json(row);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Actualizar perfil de cliente y, si se envían, el nombre y el correo de su cuenta
export const updateClient = async (req, res) => {
  try {
    const { id_client } = req.params;
    const { phone, address, eps, emergency_contact, name, email } = req.body;
    const account = name === undefined && email === undefined ? {} : parseAccount({ name, email });
    if (account.error) {
      return res.status(400).json({ message: account.error });
    }

    const updated = await sql.begin(async (tx) => {
      const [profile] = await tx`
        UPDATE clients_profile
        SET phone = ${phone}, address = ${address},
            eps = ${eps}, emergency_contact = ${emergency_contact}
        WHERE id = ${id_client} AND gym_id = ${req.user.gym_id}
        RETURNING *
      `;
      if (profile && account.name) {
        await tx`
          UPDATE users SET name = ${account.name}, email = ${account.email}
          WHERE id = ${profile.user_id}
        `;
      }
      return profile && { ...profile, ...account };
    });

    if (!updated) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    res.json(updated);
  } catch (error) {
    if (isDuplicate(error)) {
      return res.status(409).json({ message: "El email ya está registrado" });
    }
    res.status(500).json({ error: error.message });
  }
};

// Borrar cliente — borra el user y en cascada el client_profile
export const deleteClient = async (req, res) => {
  try {
    const { id_user } = req.params;

    const result = await sql`
      DELETE FROM users
      WHERE id = ${id_user} AND gym_id = ${req.user.gym_id} AND role = 'client'
      RETURNING id
    `;

    if (result.length === 0) {
      return res.status(404).json({ message: "Cliente no encontrado" });
    }

    res.json({ message: "Cliente eliminado correctamente" });
  } catch (error) {
    if (isStillReferenced(error)) {
      return res.status(409).json({ message: "No se puede eliminar: tiene progreso, asistencia o rutinas registradas" });
    }
    res.status(500).json({ error: error.message });
  }
};