// La suite borra el esquema completo: solo se admite una base local desechable.
const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

export const assertTestDatabaseUrl = (databaseUrl) => {
  const url = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
  const isSafe =
    url !== null &&
    ["postgres:", "postgresql:"].includes(url.protocol) &&
    LOCAL_HOSTS.includes(url.hostname) &&
    url.pathname.endsWith("_test") &&
    // postgres.js permite que un parámetro como ?database= sustituya la base
    url.search === "";

  if (!isSafe) {
    // No se imprime la URL porque puede contener credenciales
    throw new Error(
      "Pruebas abortadas: la base debe ser local, terminar en _test y no llevar parámetros",
    );
  }
  return databaseUrl;
};
