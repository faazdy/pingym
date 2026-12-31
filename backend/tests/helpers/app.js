// Arranca la API real contra la base de pruebas.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";
import { assertTestDatabaseUrl } from "./guard.js";
import { seed } from "./fixtures.js";

// El entorno se fija antes de importar la app para que nunca se lea el .env real
process.env.DATABASE_URL = assertTestDatabaseUrl(
  process.env.TEST_DATABASE_URL ??
    "postgresql://postgres:postgres@127.0.0.1:55432/pingym_test",
);
process.env.JWT_SECRET = "test-secret";
process.env.DOTENV_CONFIG_PATH = fileURLToPath(new URL("./no-env-file", import.meta.url));
process.env.DOTENV_CONFIG_QUIET = "true";

const { default: app } = await import("../../app.js");
export const { default: sql } = await import("../../config/db.js");

const SCHEMA_FILE = new URL("../../../sql/init.sql", import.meta.url);

const TABLES = [
  "gyms", "users", "clients_profile", "memberships", "client_memberships",
  "lockers", "client_lockers", "exercises", "routines", "routine_exercises",
  "client_routines", "exercise_progress", "posts", "attendance",
];

let server;
let baseUrl;

// El contenedor recién creado tarda unos segundos en aceptar conexiones
const waitForDatabase = async () => {
  for (let attempt = 1; ; attempt++) {
    try {
      await sql`SELECT 1`;
      return;
    } catch (error) {
      if (attempt === 30) throw error;
      await sleep(500);
    }
  }
};

const createSchema = async () => {
  const schema = await readFile(SCHEMA_FILE, "utf8");
  await sql.unsafe(`
    SET client_min_messages TO warning;
    DROP SCHEMA public CASCADE;
    CREATE SCHEMA public;
    ${schema}
  `);
};

/** Registra los hooks: esquema limpio por archivo y datos nuevos por prueba. */
export const useTestApp = () => {
  before(async () => {
    await waitForDatabase();
    await createSchema();
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  beforeEach(async () => {
    await sql.unsafe(`TRUNCATE ${TABLES.join(", ")}`);
    await seed(sql);
  });

  after(async () => {
    server?.closeAllConnections();
    server?.close();
    await sql.end({ timeout: 5 });
  });
};

export const request = async (method, path, user, body) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt.sign(user, process.env.JWT_SECRET)}`,
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

// Contenido completo de la base, para comprobar que nada cambió
const snapshot = async () => {
  const content = {};
  for (const table of TABLES) {
    content[table] = [...(await sql`SELECT * FROM ${sql(table)} ORDER BY id`)];
  }
  return content;
};

/** La petición se rechaza con ese código y mensaje, sin modificar la base. */
export const assertDenied = async ([method, path, user, body], status, message) => {
  const dataBefore = await snapshot();
  const response = await request(method, path, user, body);
  assert.deepEqual(response, { status, body: { message } });
  assert.deepEqual(await snapshot(), dataBefore);
};

/** Filas de una tabla que cumplen las columnas indicadas. */
export const rows = async (table, where) => {
  const conditions = Object.entries(where).reduce(
    (query, [column, value]) => sql`${query} AND ${sql(column)} = ${value}`,
    sql`TRUE`,
  );
  return [...(await sql`SELECT * FROM ${sql(table)} WHERE ${conditions}`)];
};
