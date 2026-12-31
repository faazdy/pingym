import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const OWN_DATA_ONLY = "Solo puedes acceder a tus propios datos";
const OWN_PROGRESS_ONLY = "Solo puedes registrar tu propio progreso";

const record = (user, client_id) =>
  ["POST", "/api/progress", user, { client_id, exercise_id: ids.exercise, weight: 60, reps: 6 }];
const read = (user, profile, query = "") =>
  ["GET", `/api/progress/client/${profile}${query}`, user];

describe("S13: progress access denied", () => {
  // [nombre, usuario, perfil, mensaje al escribir, mensaje al leer]
  const cases = [
    ["another client", users.clientB, ids.profileA, OWN_PROGRESS_ONLY, OWN_DATA_ONLY],
    ["another independent user", users.soloTwo, ids.profileSoloOne, OWN_PROGRESS_ONLY, OWN_DATA_ONLY],
    ["an admin of another gym", users.adminB, ids.profileA, DENIED, DENIED],
    ["a trainer of another gym", users.trainerB, ids.profileA, DENIED, DENIED],
    ["a gym admin on an independent client", users.adminA, ids.profileSoloOne, DENIED, DENIED],
    ["an admin without gym", users.adminNoGym, ids.profileSoloOne, DENIED, DENIED],
    ["a trainer without gym", users.trainerNoGym, ids.profileSoloOne, DENIED, DENIED],
  ];
  for (const [name, user, profile, writeMessage, readMessage] of cases) {
    test(`record is denied for ${name}`, async () => {
      await assertDenied(record(user, profile), 403, writeMessage);
    });

    test(`read is denied for ${name}`, async () => {
      await assertDenied(read(user, profile), 403, readMessage);
    });
  }

  test("filtered read is denied for a trainer of another gym", async () => {
    const call = read(users.trainerB, ids.profileA, `?exercise_id=${ids.exercise}`);
    await assertDenied(call, 403, DENIED);
  });
});

describe("S13: progress access allowed", () => {
  const allowed = [
    ["the client", users.clientA, ids.profileA, ids.progressA],
    ["an admin of the gym", users.adminA, ids.profileA, ids.progressA],
    ["a trainer of the gym", users.trainerA, ids.profileA, ids.progressA],
    ["the independent client", users.soloOne, ids.profileSoloOne, ids.progressSolo],
  ];
  for (const [name, user, profile, existing] of allowed) {
    test(`record is allowed for ${name}`, async () => {
      const response = await request(...record(user, profile));

      assert.equal(response.status, 201);
      const [created] = await rows("exercise_progress", { id: response.body.id });
      assert.deepEqual([created.client_id, Number(created.weight), created.reps], [profile, 60, 6]);
    });

    test(`read is allowed for ${name}, with and without filter`, async () => {
      for (const query of ["", `?exercise_id=${ids.exercise}`]) {
        const response = await request(...read(user, profile, query));

        assert.equal(response.status, 200);
        assert.deepEqual(response.body.map((row) => row.id), [existing]);
      }
    });
  }
});
