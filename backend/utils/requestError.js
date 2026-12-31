import { isDuplicate } from "./dbErrors.js";

/** Error con respuesta para el cliente. Lanzado dentro de sql.begin, además deshace la transacción. */
export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const sendError = (res, error) => {
  if (error instanceof RequestError) return res.status(error.status).json({ message: error.message });
  // El correo es el único valor único que se escribe desde estas pantallas
  if (isDuplicate(error)) return res.status(409).json({ message: "El email ya está registrado" });
  res.status(500).json({ error: error.message });
};
