import sql from "../config/db.js";
import { insertAccount, requireNewAccount } from "../utils/accountCreation.js";
import { deleteGymData } from "../utils/gymMembers.js";
import { isUuid } from "../utils/isUuid.js";
import { RequestError, sendError } from "../utils/requestError.js";

const GYM_NOT_FOUND = "Gimnasio no encontrado";

const assertGymNameIsFree = async (tx, name, gymId = null) => {
  const [other] = await tx`SELECT id FROM gyms WHERE name = ${name} AND id IS DISTINCT FROM ${gymId}`;
  if (other) throw new RequestError(409, "Ya existe un gimnasio con ese nombre");
};

const parseGymName = (value) => {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name) throw new RequestError(400, "El nombre del gimnasio es requerido");
  return name;
};

const cleanText = (value) => (typeof value === "string" && value.trim()) || null;

export const createGymWithAdmin = async (req, res) => {
  try {
    const { gym, admin } = req.body ?? {};
    const name = parseGymName(gym?.name);
    const account = requireNewAccount(admin);

    const created = await sql.begin(async (tx) => {
      await assertGymNameIsFree(tx, name);
      const [newGym] = await tx`
        INSERT INTO gyms (name, address, phone)
        VALUES (${name}, ${cleanText(gym.address)}, ${cleanText(gym.phone)})
        RETURNING id, name, address, phone, is_active, created_at
      `;
      return { gym: newGym, admin: await insertAccount(tx, account, "admin", newGym.id) };
    });
    res.status(201).json(created);
  } catch (error) {
    sendError(res, error);
  }
};

export const getAllGyms = async (req, res) => {
  try {
    const gyms = await sql`
      SELECT g.id, g.name, g.address, g.phone, g.is_active, g.created_at, (
        SELECT json_build_object('id', u.id, 'name', u.name, 'email', u.email)
        FROM users u
        WHERE u.gym_id = g.id AND u.role = 'admin'
        ORDER BY u.created_at ASC
        LIMIT 1
      ) AS admin
      FROM gyms g
      ORDER BY g.created_at DESC
    `;
    res.json(gyms);
  } catch (error) {
    sendError(res, error);
  }
};

// El admin anterior sigue en el equipo como entrenador
const replaceAdmin = async (tx, gymId, { admin_id: adminId, admin }) => {
  let newAdminId = adminId;
  if (admin) {
    newAdminId = (await insertAccount(tx, admin, "admin", gymId)).id;
  } else {
    const [promoted] = isUuid(adminId)
      ? await tx`
          UPDATE users SET role = 'admin'
          WHERE id = ${adminId} AND gym_id = ${gymId} AND role IN ('admin', 'trainer')
          RETURNING id
        `
      : [];
    if (!promoted) throw new RequestError(400, "El administrador debe ser del equipo de este gimnasio");
  }
  await tx`
    UPDATE users SET role = 'trainer'
    WHERE gym_id = ${gymId} AND role = 'admin' AND id <> ${newAdminId}
  `;
};

/** Cambia solo lo que recibe: name, address, phone, is_active y admin_id (del equipo) o admin (nuevo). */
export const updateGym = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, phone, is_active, admin_id, admin } = req.body ?? {};
    if (!isUuid(id)) throw new RequestError(404, GYM_NOT_FOUND);
    if (is_active !== undefined && typeof is_active !== "boolean") {
      throw new RequestError(400, "El estado debe ser verdadero o falso");
    }

    const changes = { name, address, phone, is_active };
    if (name !== undefined) changes.name = parseGymName(name);
    if (address !== undefined) changes.address = cleanText(address);
    if (phone !== undefined) changes.phone = cleanText(phone);
    const newAdmin = admin && requireNewAccount(admin);

    const updated = await sql.begin(async (tx) => {
      const [gym] = await tx`SELECT * FROM gyms WHERE id = ${id} FOR UPDATE`;
      if (!gym) throw new RequestError(404, GYM_NOT_FOUND);
      if (changes.name !== undefined) await assertGymNameIsFree(tx, changes.name, id);
      if (newAdmin || admin_id !== undefined) await replaceAdmin(tx, id, { admin_id, admin: newAdmin });

      for (const field of Object.keys(changes)) {
        if (changes[field] === undefined) changes[field] = gym[field];
      }
      const [saved] = await tx`
        UPDATE gyms SET ${tx(changes)} WHERE id = ${id}
        RETURNING id, name, address, phone, is_active, created_at
      `;
      return saved;
    });
    res.json(updated);
  } catch (error) {
    sendError(res, error);
  }
};

export const deleteGym = async (req, res) => {
  try {
    const { id } = req.params;
    await sql.begin(async (tx) => {
      // El bloqueo impide que alguien se registre en el gym mientras se borra
      const [gym] = isUuid(id) ? await tx`SELECT id FROM gyms WHERE id = ${id} FOR UPDATE` : [];
      if (!gym) throw new RequestError(404, GYM_NOT_FOUND);
      await deleteGymData(tx, id);
    });
    res.json({ message: "Gimnasio eliminado" });
  } catch (error) {
    sendError(res, error);
  }
};

export const getStats = async (req, res) => {
  try {
    const [stats] = await sql`
      SELECT
        (SELECT COUNT(*) FROM gyms)::int AS gyms,
        (SELECT COUNT(*) FROM gyms WHERE is_active)::int AS active_gyms,
        (SELECT COUNT(*) FROM users WHERE role <> 'superadmin')::int AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'client')::int AS clients,
        (SELECT COUNT(*) FROM routines)::int AS routines
    `;
    res.json(stats);
  } catch (error) {
    sendError(res, error);
  }
};
