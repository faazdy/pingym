/** Roles que asigna el superadmin. Un independiente es un cliente sin gimnasio. */
export const ROLES = [
  { value: "client", label: "Cliente", plural: "Clientes", tone: "neutral" },
  { value: "trainer", label: "Entrenador", plural: "Entrenadores", tone: "info" },
  { value: "admin", label: "Admin de gimnasio", plural: "Admins de gimnasio", tone: "dark" },
  { value: "independent", label: "Independiente", plural: "Independientes", tone: "warn" },
];

export const getRole = (user) => (user.role === "client" && !user.gym_id ? "independent" : user.role);

export const getRoleInfo = (user) => ROLES.find((role) => role.value === getRole(user));
