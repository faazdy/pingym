import postgres from "postgres";
import "dotenv/config";
import { getSslOption } from "./ssl.js";

const databaseUrl = process.env.DATABASE_URL;

// Las columnas TIMESTAMP guardan hora UTC sin indicarlo. Sin esto se leerían
// en la zona horaria del servidor y el día mostrado podría ser otro.
const TIMESTAMP_TYPE = 1114;
const utcTimestamp = {
  to: TIMESTAMP_TYPE,
  from: [TIMESTAMP_TYPE],
  serialize: (value) => new Date(value).toISOString(),
  parse: (text) => new Date(`${text.replace(" ", "T")}Z`),
};

const sql = postgres(databaseUrl, {
  ssl: getSslOption(databaseUrl),
  types: { utcTimestamp },
});

export default sql;