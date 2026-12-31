import bcrypt from "bcrypt";
import { parseNewAccount } from "./account.js";
import { RequestError } from "./requestError.js";

/** Valida los datos de una cuenta nueva. Lanza RequestError si no sirven. */
export const requireNewAccount = (body) => {
  const account = parseNewAccount(body);
  if (account.error) throw new RequestError(400, account.error);
  return account;
};

/** Crea la cuenta. Hay correos antiguos con mayúsculas: se comparan sin distinguirlas. */
export const insertAccount = async (tx, { name, email, password }, role, gymId = null) => {
  const [existing] = await tx`SELECT id FROM users WHERE LOWER(email) = ${email}`;
  if (existing) throw new RequestError(409, "El email ya está registrado");
  const [created] = await tx`
    INSERT INTO users (gym_id, name, email, password, role)
    VALUES (${gymId}, ${name}, ${email}, ${await bcrypt.hash(password, 10)}, ${role})
    RETURNING id, name, email, role, gym_id, is_active, created_at
  `;
  return created;
};
