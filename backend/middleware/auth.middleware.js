import jwt from "jsonwebtoken";
import sql from "../config/db.js";

// El token dura días: se comprueba que la cuenta y su gym sigan activos, con los mismos permisos
// y con la misma contraseña. Desactivar un gym nunca deja fuera a un superadmin.
const isSessionCurrent = async ({ id, role, gym_id, iat }) => {
  const [user] = await sql`
    SELECT u.role, u.gym_id, u.password_changed_at,
      u.is_active AND (u.role = 'superadmin' OR COALESCE(g.is_active, TRUE)) AS is_active
    FROM users u
    LEFT JOIN gyms g ON g.id = u.gym_id
    WHERE u.id = ${id ?? null}
  `;
  if (!user?.is_active || user.role !== role || user.gym_id !== (gym_id ?? null)) return false;
  // iat va en segundos enteros
  return !user.password_changed_at || iat >= Math.floor(user.password_changed_at.getTime() / 1000);
};

export const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token requerido" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }

  try {
    if (!(await isSessionCurrent(decoded))) {
      return res.status(401).json({ message: "Tu sesión ya no es válida. Inicia sesión de nuevo" });
    }
  } catch (err) {
    // Un fallo de la base no es un token inválido: no debe cerrar la sesión
    return res.status(500).json({ error: err.message });
  }

  req.user = decoded; // { id, role, gym_id, client_profile_id }
  next();
};

export const verifySuperAdmin = (req, res, next) => {
  if (req.user.role !== "superadmin") {
    return res.status(403).json({ message: "Acceso denegado. Se requiere rol superadmin" });
  }
  next();
};

export const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Acceso denegado. Se requiere rol admin" });
  }
  next();
};

export const isAdminOrTrainer = (req, res, next) => {
  if (!["admin", "trainer"].includes(req.user.role)) {
    return res.status(403).json({ message: "Acceso denegado" });
  }
  next();
};

/** Usuario debe tener gym (admin, trainer o cliente de gym). No aplica a usuario independiente. */
export const requireGym = (req, res, next) => {
  if (req.user.gym_id == null) {
    return res.status(403).json({ message: "Acceso denegado. Recurso solo para usuarios vinculados a un gym" });
  }
  next();
};

/** Solo cliente puede acceder y solo a su propio client_id (param). */
export const requireOwnClient = (paramName = "client_id") => (req, res, next) => {
  const clientId = req.params[paramName] || req.body?.[paramName];
  if (!clientId) return res.status(400).json({ message: "client_id requerido" });
  if (req.user.role === "client") {
    if (req.user.client_profile_id !== clientId) {
      return res.status(403).json({ message: "Solo puedes acceder a tus propios datos" });
    }
  }
  next();
};

/** Admin o trainer con gym; o cliente solo si accede a su propio client_id. */
export const requireGymOrOwnClient = (paramName = "client_id") => (req, res, next) => {
  if (["admin", "trainer"].includes(req.user.role)) {
    if (req.user.gym_id == null) return res.status(403).json({ message: "Acceso denegado" });
    return next();
  }
  if (req.user.role === "client") {
    const clientId = req.params[paramName] || req.body?.[paramName];
    if (!clientId || req.user.client_profile_id !== clientId) {
      return res.status(403).json({ message: "Solo puedes acceder a tus propios datos" });
    }
    return next();
  }
  return res.status(403).json({ message: "Acceso denegado" });
};