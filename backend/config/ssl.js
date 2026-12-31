// URL.hostname devuelve las direcciones IPv6 entre corchetes
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

// El Postgres local no ofrece SSL. Si la URL falta o no se puede analizar, se mantiene SSL
export const getSslOption = (databaseUrl) => {
  const isLocalHost =
    URL.canParse(databaseUrl) && LOCAL_HOSTS.includes(new URL(databaseUrl).hostname);
  return isLocalHost ? false : { rejectUnauthorized: false };
};
