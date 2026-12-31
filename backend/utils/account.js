/** Valida nombre y correo de una cuenta. Devuelve { name, email } limpios o { error }. */
export const parseAccount = ({ name, email }) => {
  const account = {
    name: typeof name === "string" ? name.trim() : "",
    email: typeof email === "string" ? email.trim() : "",
  };
  if (!account.name || !account.email) return { error: "Nombre y correo son requeridos" };
  if (!/^\S+@\S+$/.test(account.email)) return { error: "El correo no es válido" };
  return account;
};
