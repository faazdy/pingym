import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const NEEDS_GYM = "Acceso denegado. Recurso solo para usuarios vinculados a un gym";

const occupy = async (locker_id, client_id) => {
  await sql`UPDATE lockers SET status = 'occupied' WHERE id = ${locker_id}`;
  await sql`
    INSERT INTO client_lockers (client_id, locker_id, start_date)
    VALUES (${client_id}, ${locker_id}, '2026-01-01')
  `;
};

describe("S6: assign locker", () => {
  const body = { client_id: ids.profileB, locker_id: ids.lockerB };

  test("is denied for a locker of another gym", async () => {
    await assertDenied(["POST", "/api/lockers/assign", users.adminA, body], 403, DENIED);
  });

  test("is denied for an admin without gym on a locker without gym", async () => {
    const noGym = { client_id: ids.profileSoloOne, locker_id: ids.lockerNoGym };
    await assertDenied(["POST", "/api/lockers/assign", users.adminNoGym, noGym], 403, NEEDS_GYM);
  });

  test("admin assigns a locker of the own gym", async () => {
    const response = await request("POST", "/api/lockers/assign", users.adminB, body);

    assert.equal(response.status, 201);
    assert.equal((await rows("client_lockers", body)).length, 1);
    assert.equal((await rows("lockers", { id: ids.lockerB }))[0].status, "occupied");
  });
});

describe("S6: release locker", () => {
  const body = { client_id: ids.profileB, locker_id: ids.lockerB };

  test("is denied for a locker of another gym", async () => {
    await occupy(ids.lockerB, ids.profileB);
    await assertDenied(["POST", "/api/lockers/release", users.adminA, body], 403, DENIED);
  });

  test("admin releases a locker of the own gym", async () => {
    await occupy(ids.lockerB, ids.profileB);

    const response = await request("POST", "/api/lockers/release", users.adminB, body);

    assert.equal(response.status, 200);
    assert.notEqual((await rows("client_lockers", body))[0].end_date, null);
    assert.equal((await rows("lockers", { id: ids.lockerB }))[0].status, "available");
  });
});

describe("S6: delete locker", () => {
  test("is denied for a locker of another gym", async () => {
    await assertDenied(["DELETE", `/api/lockers/${ids.lockerB}`, users.adminA], 403, DENIED);
  });

  test("does not reveal whether a locker of another gym is occupied", async () => {
    await occupy(ids.lockerB, ids.profileB);
    await assertDenied(["DELETE", `/api/lockers/${ids.lockerB}`, users.adminA], 403, DENIED);
  });

  test("is denied for an admin without gym on a locker without gym", async () => {
    await assertDenied(["DELETE", `/api/lockers/${ids.lockerNoGym}`, users.adminNoGym], 403, NEEDS_GYM);
  });

  test("admin deletes a locker of the own gym", async () => {
    const response = await request("DELETE", `/api/lockers/${ids.lockerA}`, users.adminA);

    assert.equal(response.status, 200);
    assert.deepEqual(await rows("lockers", { id: ids.lockerA }), []);
  });
});
