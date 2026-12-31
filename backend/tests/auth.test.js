import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const NOT_FOUND = "Usuario no encontrado";
const gymData = { name_gym: "Renamed", address: "Street 1", phone: "123" };
const userData = { name: "Renamed", email: "renamed@test.local" };

describe("S3: update and delete gym", () => {
  for (const method of ["PUT", "DELETE"]) {
    test(`${method} is denied for another gym`, async () => {
      await assertDenied([method, `/api/auth/gym/${ids.gymB}`, users.adminA, gymData], 403, DENIED);
    });

    test(`${method} is denied for an admin without gym`, async () => {
      await assertDenied([method, `/api/auth/gym/${ids.gymA}`, users.adminNoGym, gymData], 403, DENIED);
    });
  }

  test("admin updates the own gym", async () => {
    const response = await request("PUT", `/api/auth/gym/${ids.gymA}`, users.adminA, gymData);

    assert.equal(response.status, 200);
    const [gym] = await rows("gyms", { id: ids.gymA });
    assert.deepEqual([gym.name, gym.address, gym.phone], ["Renamed", "Street 1", "123"]);
  });

  test("admin deletes the own gym", async () => {
    // Un gym sin rutinas ni historial: el borrado en cascada de S18 queda fuera
    const gym = "00000000-0000-4000-9000-000000000001";
    await sql`INSERT INTO gyms (id, name) VALUES (${gym}, 'Empty')`;
    await sql`UPDATE users SET gym_id = ${gym} WHERE id = ${ids.adminNoGym}`;

    const response = await request("DELETE", `/api/auth/gym/${gym}`, { ...users.adminNoGym, gym_id: gym });

    assert.equal(response.status, 200);
    assert.deepEqual(await rows("gyms", { id: gym }), []);
  });
});

describe("S4: update and delete user", () => {
  for (const method of ["PUT", "DELETE"]) {
    test(`${method} is denied for a user of another gym`, async () => {
      await assertDenied([method, `/api/auth/user/${ids.clientB}`, users.adminA, userData], 404, NOT_FOUND);
    });

    test(`${method} is denied for an independent user`, async () => {
      await assertDenied([method, `/api/auth/user/${ids.soloOne}`, users.adminA, userData], 404, NOT_FOUND);
    });

    test(`${method} by an admin without gym does not reach users without gym`, async () => {
      await assertDenied([method, `/api/auth/user/${ids.soloOne}`, users.adminNoGym, userData], 404, NOT_FOUND);
    });
  }

  test("admin updates a user of the own gym", async () => {
    const response = await request("PUT", `/api/auth/user/${ids.clientA}`, users.adminA, userData);

    assert.equal(response.status, 200);
    const [user] = await rows("users", { id: ids.clientA });
    assert.deepEqual([user.name, user.email], ["Renamed", "renamed@test.local"]);
  });

  test("admin deletes a user of the own gym", async () => {
    const [{ id }] = await sql`
      INSERT INTO users (gym_id, name, email, password, role)
      VALUES (${ids.gymA}, 'Temp', 'temp@test.local', 'unused', 'trainer')
      RETURNING id
    `;

    const response = await request("DELETE", `/api/auth/user/${id}`, users.adminA);

    assert.equal(response.status, 200);
    assert.deepEqual(await rows("users", { id }), []);
  });
});
