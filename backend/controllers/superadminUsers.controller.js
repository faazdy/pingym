import bcrypt from "bcrypt";
import sql from "../config/db.js";
import { getPasswordError, parseAccount } from "../utils/account.js";
import { insertAccount, requireNewAccount } from "../utils/accountCreation.js";
import { isStillReferenced } from "../utils/dbErrors.js";
import { closeClientMembership, closeStaffMembership, releaseLockers } from "../utils/gymMembers.js";
import { isUuid } from "../utils/isUuid.js";
import { RequestError, sendError } from "../utils/requestError.js";

const HAS_HISTORY = "No se puede eliminar: tiene rutinas, progreso, asistencia o noticias. Desactiva la cuenta";
const ROLES = ["admin", "trainer", "client"];

// ─── Usuarios (todos menos los superadmins) ──────────────────────
export const getUsers = async (req, res) => {
  try {
    const users = await sql`
      SELECT u.id, u.name, u.email, u.role, u.gym_id, u.is_active, u.created_at, g.name AS gym_name, (
        SELECT cp.phone FROM clients_profile cp WHERE cp.user_id = u.id LIMIT 1
      ) AS phone
      FROM users u
      LEFT JOIN gyms g ON g.id = u.gym_id
      WHERE u.role <> 'superadmin'
      ORDER BY u.name
    `;
    res.json(users);
  } catch (error) {
    sendError(res, error);
  }
};

// El bloqueo evita que dos cambios simultáneos partan de datos viejos
const lockUser = async (tx, id) => {
  const [user] = isUuid(id)
    ? await tx`SELECT * FROM users WHERE id = ${id} AND role <> 'superadmin' FOR UPDATE`
    : [];
  if (!user) throw new RequestError(404, "Usuario no encontrado");
  return user;
};

const validateMembership = async (tx, { role, gym_id: gymId }) => {
  if (!ROLES.includes(role)) throw new RequestError(400, "Rol inválido");
  if (gymId === null) {
    if (role !== "client") throw new RequestError(400, "Elige el gimnasio de esta persona");
    return;
  }
  const [gym] = isUuid(gymId) ? await tx`SELECT id FROM gyms WHERE id = ${gymId} FOR KEY SHARE` : [];
  if (!gym) throw new RequestError(400, "Gimnasio no encontrado");
};

const isClientOfGym = (user) => user.role === "client" && user.gym_id !== null;
const isStaff = (user) => user.role !== "client";

const applyMembershipChange = async (tx, before, after) => {
  const sameGym = before.gym_id === after.gym_id;
  if (isClientOfGym(before) && !(isClientOfGym(after) && sameGym)) {
    await closeClientMembership(tx, before, after.gym_id);
  }
  if (isStaff(before) && !(isStaff(after) && sameGym)) {
    await closeStaffMembership(tx, before);
  }

  // Quien no es cliente conserva su ficha y su historial, pero fuera de la lista de clientes
  const profileGymId = after.role === "client" ? after.gym_id : null;
  const profiles = await tx`
    UPDATE clients_profile SET gym_id = ${profileGymId} WHERE user_id = ${before.id} RETURNING id
  `;
  if (after.role === "client" && profiles.length === 0) {
    await tx`INSERT INTO clients_profile (gym_id, user_id) VALUES (${profileGymId}, ${before.id})`;
  }
};

/**
 * Cambia solo lo que recibe: name, email, phone (clientes), role, gym_id, is_active y password.
 * Un usuario independiente es un client con gym_id null.
 */
export const updateUser = async (req, res) => {
  try {
    const changes = req.body ?? {};
    if (changes.is_active !== undefined && typeof changes.is_active !== "boolean") {
      throw new RequestError(400, "El estado debe ser verdadero o falso");
    }
    const passwordError = changes.password !== undefined && getPasswordError(changes.password);
    if (passwordError) throw new RequestError(400, passwordError);
    const newPassword = changes.password && (await bcrypt.hash(changes.password, 10));

    const updated = await sql.begin(async (tx) => {
      const user = await lockUser(tx, req.params.id);
      const {
        name = user.name, email = user.email, role = user.role, gym_id = user.gym_id, is_active = user.is_active,
      } = changes;

      const account = parseAccount({ name, email });
      if (account.error) throw new RequestError(400, account.error);

      if (role !== user.role || gym_id !== user.gym_id) {
        await validateMembership(tx, { role, gym_id });
        await applyMembershipChange(tx, user, { role, gym_id });
      }
      if (changes.phone !== undefined && role === "client") {
        const phone = String(changes.phone ?? "").trim() || null;
        await tx`UPDATE clients_profile SET phone = ${phone} WHERE user_id = ${user.id}`;
      }
      const [saved] = await tx`
        UPDATE users SET
          name = ${account.name}, email = ${account.email}, role = ${role}, gym_id = ${gym_id},
          is_active = ${is_active}, password = ${newPassword || user.password}
        WHERE id = ${user.id}
        RETURNING id, name, email, role, gym_id, is_active
      `;
      return saved;
    });
    res.json(updated);
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteUser = async (req, res) => {
  try {
    await sql.begin(async (tx) => {
      const { id } = await lockUser(tx, req.params.id);
      // Se comprueba aquí porque algunas bases borrarían el historial en cascada
      const [{ has_history: hasHistory }] = await tx`
        SELECT EXISTS (SELECT 1 FROM routines WHERE trainer_id = ${id})
          OR EXISTS (SELECT 1 FROM posts WHERE author_id = ${id})
          OR EXISTS (SELECT 1 FROM exercise_progress ep JOIN clients_profile cp ON cp.id = ep.client_id WHERE cp.user_id = ${id})
          OR EXISTS (SELECT 1 FROM attendance a JOIN clients_profile cp ON cp.id = a.client_id WHERE cp.user_id = ${id})
          AS has_history
      `;
      if (hasHistory) throw new RequestError(409, HAS_HISTORY);

      await releaseLockers(tx, id);
      // Sin dueño ni gym pasarían a formar parte del catálogo global
      await tx`DELETE FROM exercises WHERE created_by = ${id} AND gym_id IS NULL`;
      await tx`DELETE FROM users WHERE id = ${id}`;
    });
    res.json({ message: "Usuario eliminado" });
  } catch (error) {
    if (isStillReferenced(error)) return res.status(409).json({ message: HAS_HISTORY });
    sendError(res, error);
  }
};

// ─── Superadmins ─────────────────────────────────────────────────
export const getSuperadmins = async (req, res) => {
  try {
    const superadmins = await sql`
      SELECT id, name, email, is_active, created_at
      FROM users WHERE role = 'superadmin' ORDER BY created_at, id
    `;
    res.json(superadmins);
  } catch (error) {
    sendError(res, error);
  }
};

export const createSuperadmin = async (req, res) => {
  try {
    const account = requireNewAccount(req.body);
    res.status(201).json(await insertAccount(sql, account, "superadmin"));
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteSuperadmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.id) throw new RequestError(409, "No puedes quitarte el acceso a ti mismo");

    await sql.begin(async (tx) => {
      // Con todos bloqueados, dos superadmins no pueden quitarse el acceso a la vez y dejar cero
      const superadmins = await tx`SELECT id FROM users WHERE role = 'superadmin' ORDER BY id FOR UPDATE`;
      if (!superadmins.some((item) => item.id === req.user.id)) {
        throw new RequestError(401, "Tu sesión ya no es válida. Inicia sesión de nuevo");
      }
      if (!superadmins.some((item) => item.id === id)) throw new RequestError(404, "Superadmin no encontrado");
      await tx`DELETE FROM users WHERE id = ${id}`;
    });
    res.json({ message: "Acceso retirado" });
  } catch (error) {
    sendError(res, error);
  }
};
