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

const MIN_PASSWORD_LENGTH = 8;

export const getPasswordError = (password) =>
  typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH
    ? null
    : `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;

/** Como parseAccount, para una cuenta nueva: exige contraseña y guarda el correo en minúsculas. */
export const parseNewAccount = (body) => {
  const account = parseAccount(body ?? {});
  if (account.error) return account;
  const passwordError = getPasswordError(body.password);
  if (passwordError) return { error: passwordError };
  return { ...account, email: account.email.toLowerCase(), password: body.password };
};
