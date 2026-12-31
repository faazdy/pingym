import postgres from "postgres";
import "dotenv/config";

// URL.hostname devuelve las direcciones IPv6 entre corchetes
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

const databaseUrl = process.env.DATABASE_URL;

// El Postgres local no ofrece SSL. Si la URL falta o no se puede analizar, se mantiene SSL
const isLocalHost =
  URL.canParse(databaseUrl) && LOCAL_HOSTS.includes(new URL(databaseUrl).hostname);

const sql = postgres(databaseUrl, {
  ssl: isLocalHost ? false : { rejectUnauthorized: false }
});

export default sql;