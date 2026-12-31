import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const OWN_DATA_ONLY = "Solo puedes acceder a tus propios datos";
const NOT_FOUND = "Registro no encontrado";
const NONE = "Indica al menos weight o reps";
const BAD_WEIGHT = "weight debe ser un número mayor o igual a 0";
const BAD_REPS = "reps debe ser un número entero mayor o igual a 0";

const record = (values, client_id = ids.profileA) =>
  ["POST", "/api/progress", users.clientA, { client_id, exercise_id: ids.exercise, ...values }];
const update = (user, id, body) => ["PUT", `/api/progress/${id}`, user, body];
const remove = (user, id) => ["DELETE", `/api/progress/${id}`, user];

const stored = async (id) => {
  const [row] = await rows("exercise_progress", { id });
  return [row.weight, row.reps];
};

const invalid = [
  ["no values", {}, NONE],
  ["both null", { weight: null, reps: null }, NONE],
  ["a negative weight", { weight: -1 }, BAD_WEIGHT],
  ["a text weight", { weight: "60" }, BAD_WEIGHT],
  ["an empty weight", { weight: "", reps: 5 }, BAD_WEIGHT],
  ["negative reps", { reps: -1 }, BAD_REPS],
  ["decimal reps", { reps: 2.5 }, BAD_REPS],
  ["text reps", { weight: 5, reps: "abc" }, BAD_REPS],
  ["reps beyond the column range", { reps: 3_000_000_000 }, BAD_REPS],
];

describe("S21: value validation", () => {
  for (const [name, values, message] of invalid) {
    test(`record rejects ${name}`, async () => {
      await assertDenied(record(values), 400, message);
    });

    test(`update rejects ${name}`, async () => {
      await assertDenied(update(users.clientA, ids.progressA, values), 400, message);
    });
  }

  // JSON no transporta NaN ni Infinity: se prueban sobre la función
  test("rejects values that are not finite", async () => {
    const { getProgressValuesError } = await import("../utils/progressValues.js");
    for (const value of [NaN, Infinity]) {
      assert.equal(getProgressValuesError({ weight: value }), BAD_WEIGHT);
      assert.equal(getProgressValuesError({ reps: value }), BAD_REPS);
    }
  });

  test("accepts zero and decimal weight", async () => {
    for (const values of [{ weight: 0 }, { reps: 0 }, { weight: 2.5, reps: 3 }]) {
      const response = await request(...record(values));
      assert.equal(response.status, 201);
    }
  });
});

const owners = [
  ["the client", users.clientA, ids.progressA],
  ["a trainer of the gym", users.trainerA, ids.progressA],
  ["an admin of the gym", users.adminA, ids.progressA],
  ["the independent client", users.soloOne, ids.progressSolo],
];

const strangers = [
  ["another client", users.clientB, ids.progressA, OWN_DATA_ONLY],
  ["another independent user", users.soloTwo, ids.progressSolo, OWN_DATA_ONLY],
  ["a trainer of another gym", users.trainerB, ids.progressA, DENIED],
  ["an admin of another gym", users.adminB, ids.progressA, DENIED],
  ["a gym admin on an independent client", users.adminA, ids.progressSolo, DENIED],
  ["an admin without gym", users.adminNoGym, ids.progressSolo, DENIED],
];

describe("S22: update and delete records", () => {
  for (const [name, user, id] of owners) {
    test(`update is allowed for ${name}`, async () => {
      const response = await request(...update(user, id, { weight: 77.5, reps: 4 }));

      assert.equal(response.status, 200);
      assert.deepEqual([response.body.id, response.body.weight, response.body.reps], [id, "77.5", 4]);
      assert.deepEqual(await stored(id), ["77.5", 4]);
    });

    test(`delete is allowed for ${name}`, async () => {
      const response = await request(...remove(user, id));

      assert.deepEqual(response, { status: 200, body: { message: "Registro eliminado" } });
      assert.deepEqual(await rows("exercise_progress", { id }), []);
    });
  }

  for (const [name, user, id, message] of strangers) {
    test(`update is denied for ${name}`, async () => {
      await assertDenied(update(user, id, { weight: 1 }), 403, message);
    });

    test(`delete is denied for ${name}`, async () => {
      await assertDenied(remove(user, id), 403, message);
    });
  }

  for (const id of ["00000000-0000-4000-9000-000000000099", "not-a-uuid"]) {
    test(`responds 404 for the record ${id}`, async () => {
      await assertDenied(update(users.clientA, id, { weight: 1 }), 404, NOT_FOUND);
      await assertDenied(remove(users.clientA, id), 404, NOT_FOUND);
    });
  }

  test("update keeps the field that is not sent", async () => {
    await request(...update(users.clientA, ids.progressA, { weight: 0 }));
    assert.deepEqual(await stored(ids.progressA), ["0", 8]);

    await request(...update(users.clientA, ids.progressA, { weight: null, reps: 12 }));
    assert.deepEqual(await stored(ids.progressA), ["0", 12]);
  });
});
