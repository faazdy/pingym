import postgres from "postgres";
import "dotenv/config";
import { getSslOption } from "./ssl.js";

const databaseUrl = process.env.DATABASE_URL;

const sql = postgres(databaseUrl, {
  ssl: getSslOption(databaseUrl)
});

export default sql;