import bcrypt from "bcrypt";
import { parseNewAccount } from "./account.js";
import { RequestError } from "./requestError.js";

/** Valida los datos de una cuenta nueva. Lanza RequestError si no sirven. */
export const requireNewAccount = (body) => {
  const account = parseNewAccount(body);
  if (account.error) throw new RequestError(400, account.error);
  return account;
};

/**
 * Hay correos antiguos con mayúsculas: se comparan sin distinguirlas.
 * Al editar se indica la propia cuenta, que siempre puede conservar el correo que ya tiene.
 */
export const assertEmailIsFree = async (tx, email, ownUserId = null) => {
  const [existing] = await tx`
    SELECT id FROM users WHERE LOWER(email) = LOWER(${email}) AND id IS DISTINCT FROM ${ownUserId}
      AND NOT EXISTS (SELECT 1 FROM users own WHERE own.id = ${ownUserId} AND own.email = ${email})
  `;
  if (existing) throw new RequestError(409, "El email ya está registrado");
};

export const insertAccount = async (tx, { name, email, password }, role, gymId = null) => {
  await assertEmailIsFree(tx, email);
  const [created] = await tx`
    INSERT INTO users (gym_id, name, email, password, role)
    VALUES (${gymId}, ${name}, ${email}, ${await bcrypt.hash(password, 10)}, ${role})
    RETURNING id, name, email, role, gym_id, is_active, created_at
  `;
  return created;
};
