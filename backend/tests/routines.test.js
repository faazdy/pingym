import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const OWN_DATA_ONLY = "Solo puedes acceder a tus propios datos";
const NEEDS_GYM = "Acceso denegado. Recurso solo para usuarios vinculados a un gym";

const link = (routine_id, client_id) => ({ routine_id, client_id });

// Espera a que la petición lanzada quede bloqueada por la transacción abierta
const waitForLock = async (tx) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const [{ waiting }] = await tx`SELECT EXISTS (SELECT 1 FROM pg_locks WHERE NOT granted) AS waiting`;
    if (waiting) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail("the request did not reach the lock");
};

describe("S11: create routine", () => {
  const create = (user, trainer) =>
    ["POST", "/api/routines", user, { name: "New", trainer_id: trainer && ids[trainer] }];

  const denied = [
    ["a client naming a user of another gym", create(users.clientA, "clientB")],
    ["a client naming a trainer of the own gym", create(users.clientA, "trainerA")],
    ["an admin naming a trainer of another gym", create(users.adminA, "trainerB")],
    ["an admin naming a client", create(users.adminA, "clientA")],
  ];
  for (const [name, call] of denied) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(call, 403, DENIED);
    });
  }

  // [nombre, petición, trainer_id guardado]
  const allowed = [
    ["an admin naming a trainer of the own gym", create(users.adminA, "trainerA"), ids.trainerA],
    ["a client naming themselves", create(users.clientA, "clientA"), ids.clientA],
    ["a client without trainer_id", create(users.clientA), ids.clientA],
    ["an independent user", create(users.soloOne, "soloOne"), ids.soloOne],
  ];
  for (const [name, call, trainer_id] of allowed) {
    test(`is allowed for ${name}`, async () => {
      const response = await request(...call);

      assert.equal(response.status, 201);
      assert.equal((await rows("routines", { name: "New", trainer_id })).length, 1);
    });
  }
});

describe("S9: assign routine", () => {
  const assign = (user, routine, profile) =>
    ["POST", "/api/routines/assign", user, link(routine, profile)];

  const cases = [
    ["routine and client of another gym", assign(users.adminA, ids.routineB, ids.profileB), DENIED],
    ["a routine of another gym", assign(users.trainerA, ids.routineB, ids.profileA), DENIED],
    ["a client of another gym", assign(users.adminA, ids.routineA, ids.profileB), DENIED],
    ["an independent routine", assign(users.adminA, ids.routineSolo, ids.profileA), DENIED],
    ["an independent client", assign(users.adminA, ids.routineA, ids.profileSoloOne), DENIED],
    ["an admin without gym", assign(users.adminNoGym, ids.routineSolo, ids.profileSoloOne), NEEDS_GYM],
  ];
  for (const [name, call, message] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(call, 403, message);
    });
  }

  for (const role of ["adminA", "trainerA"]) {
    test(`${role} assigns a routine of the own gym`, async () => {
      const response = await request(...assign(users[role], ids.routineOfClientA, ids.profileA));

      assert.equal(response.status, 201);
      assert.equal((await rows("client_routines", link(ids.routineOfClientA, ids.profileA))).length, 1);
    });
  }
});

describe("S9 and S12: unassign routine", () => {
  const unassign = (user, routine, profile) =>
    ["DELETE", "/api/routines/unassign", user, link(routine, profile)];

  const cases = [
    ["an assignment of another gym", unassign(users.adminA, ids.routineB, ids.profileB)],
    ["a routine of another gym", unassign(users.trainerA, ids.routineB, ids.profileA)],
    ["a client of another gym", unassign(users.adminA, ids.routineA, ids.profileB)],
    ["an admin without gym", unassign(users.adminNoGym, ids.routineSolo, ids.profileSoloOne)],
  ];
  for (const [name, call] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(call, 403, DENIED);
    });
  }

  test("is denied for a client", async () => {
    await assertDenied(unassign(users.clientA, ids.routineA, ids.profileA), 403, DENIED);
  });

  for (const role of ["adminA", "trainerA"]) {
    test(`${role} removes the assignment and keeps the routine`, async () => {
      const response = await request(...unassign(users[role], ids.routineA, ids.profileA));

      assert.deepEqual(response, { status: 200, body: { message: "Rutina desasignada correctamente" } });
      assert.deepEqual(await rows("client_routines", { id: ids.assignmentA }), []);
      assert.equal((await rows("routines", { id: ids.routineA })).length, 1);
    });
  }
});

describe("S10: read client routines", () => {
  const read = (user, profile) => ["GET", `/api/routines/client/${profile}`, user];

  const cases = [
    ["another client", read(users.clientB, ids.profileA), OWN_DATA_ONLY],
    ["an admin of another gym", read(users.adminB, ids.profileA), DENIED],
    ["a trainer of another gym", read(users.trainerB, ids.profileA), DENIED],
    ["a gym admin on an independent client", read(users.adminA, ids.profileSoloOne), DENIED],
    ["an admin without gym", read(users.adminNoGym, ids.profileSoloOne), NEEDS_GYM],
  ];
  for (const [name, call, message] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(call, 403, message);
    });
  }

  for (const role of ["clientA", "adminA", "trainerA"]) {
    test(`is allowed for ${role}`, async () => {
      const response = await request(...read(users[role], ids.profileA));

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.map((row) => row.id), [ids.assignmentA]);
    });
  }
});

describe("S11: add and remove routine exercises", () => {
  const exercise = { exercise_id: ids.exercise, sets: 5, reps: 5 };
  const add = (user, routine) => ["POST", `/api/routines/${routine}/exercises`, user, exercise];
  const remove = (user, routine, entry) => ["DELETE", `/api/routines/${routine}/exercises/${entry}`, user];

  const denied = [
    ["a trainer of another gym", users.trainerB, "routineA", "entryA"],
    ["an admin of another gym", users.adminB, "routineA", "entryA"],
    ["a gym client on a routine created by someone else", users.clientA, "routineA", "entryA"],
    ["another independent user", users.soloTwo, "routineSolo", "entrySolo"],
    ["a gym admin on an independent routine", users.adminA, "routineSolo", "entrySolo"],
    ["an admin without gym", users.adminNoGym, "routineSolo", "entrySolo"],
    ["a trainer without gym", users.trainerNoGym, "routineSolo", "entrySolo"],
  ];
  for (const [name, user, routine, entry] of denied) {
    test(`add is denied for ${name}`, async () => {
      await assertDenied(add(user, ids[routine]), 403, DENIED);
    });

    test(`remove is denied for ${name}`, async () => {
      await assertDenied(remove(user, ids[routine], ids[entry]), 403, DENIED);
    });
  }

  test("remove does not delete an entry of another routine through an own routine", async () => {
    const call = remove(users.soloOne, ids.routineSolo, ids.entryB);
    await assertDenied(call, 404, "Ejercicio no encontrado");
  });

  const allowed = [
    ["an admin of the gym", users.adminA, "routineA", "entryA"],
    ["a trainer of the gym", users.trainerA, "routineOfClientA", "entryOfClientA"],
    ["a gym client on the own routine", users.clientA, "routineOfClientA", "entryOfClientA"],
    ["an independent user on the own routine", users.soloOne, "routineSolo", "entrySolo"],
  ];
  for (const [name, user, routine, entry] of allowed) {
    test(`add is allowed for ${name}`, async () => {
      const response = await request(...add(user, ids[routine]));

      assert.equal(response.status, 201);
      const [created] = await rows("routine_exercises", { id: response.body.id });
      assert.deepEqual([created.routine_id, created.sets, created.reps], [ids[routine], 5, 5]);
    });

    test(`remove is allowed for ${name}`, async () => {
      const response = await request(...remove(user, ids[routine], ids[entry]));

      assert.equal(response.status, 200);
      assert.deepEqual(await rows("routine_exercises", { id: ids[entry] }), []);
    });
  }
});

describe("S23: the creator deletes the routine", () => {
  test("a gym client deletes the own routine", async () => {
    const response = await request("DELETE", `/api/routines/${ids.routineOfClientA}`, users.clientA);

    assert.equal(response.status, 200);
    assert.equal((await rows("routines", { id: ids.routineOfClientA })).length, 0);
  });

  for (const [name, user, routine] of [
    ["a client with an assigned routine", users.clientA, ids.routineA],
    ["a client of another gym", users.clientB, ids.routineOfClientA],
    ["another independent user", users.soloTwo, ids.routineSolo],
  ]) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(["DELETE", `/api/routines/${routine}`, user], 403, DENIED);
    });
  }

  test("the creator cannot delete it while it is assigned", async () => {
    await sql`INSERT INTO client_routines ${sql(link(ids.routineOfClientA, ids.profileA))}`;

    await assertDenied(
      ["DELETE", `/api/routines/${ids.routineOfClientA}`, users.clientA],
      409,
      "La rutina está asignada a un cliente. Solo el personal del gym puede eliminarla",
    );
  });

  for (const user of ["adminA", "trainerA"]) {
    test(`${user} deletes an assigned routine and only its assignments`, async () => {
      const otherAssignments = (await rows("client_routines", {})).filter((row) => row.routine_id !== ids.routineA);
      const progress = await rows("exercise_progress", {});

      const response = await request("DELETE", `/api/routines/${ids.routineA}`, users[user]);

      assert.deepEqual(response, { status: 200, body: { message: "Rutina eliminada" } });
      assert.deepEqual(await rows("routines", { id: ids.routineA }), []);
      assert.deepEqual(await rows("client_routines", {}), otherAssignments);
      assert.deepEqual(await rows("exercise_progress", {}), progress);
    });
  }

  test("the creator is stopped when the assignment is saved at the same time", async () => {
    let pending;
    await sql.begin(async (tx) => {
      await tx`INSERT INTO client_routines ${sql(link(ids.routineOfClientA, ids.profileA))}`;
      pending = request("DELETE", `/api/routines/${ids.routineOfClientA}`, users.clientA);
      await waitForLock(tx);
    });

    assert.equal((await pending).status, 409);
    assert.equal((await rows("client_routines", { routine_id: ids.routineOfClientA })).length, 1);
  });

  test("the gym list counts the clients of each routine", async () => {
    const { status, body } = await request("GET", `/api/routines/gym/${ids.gymA}`, users.adminA);

    assert.equal(status, 200);
    const counts = Object.fromEntries(body.map((routine) => [routine.id, routine.assigned_count]));
    assert.equal(counts[ids.routineA], 1);
    assert.equal(counts[ids.routineOfClientA], 0);
  });
});

describe("S24: update routine", () => {
  const update = (user, routine, body = { name: "Renamed", description: "New" }) =>
    ["PUT", `/api/routines/${routine}`, user, body];

  for (const [name, user, routine] of [
    ["a gym client on the own routine", users.clientA, ids.routineOfClientA],
    ["an independent user on the own routine", users.soloOne, ids.routineSolo],
    ["a trainer of the gym", users.trainerA, ids.routineA],
  ]) {
    test(`is allowed for ${name}`, async () => {
      const [before] = await rows("routines", { id: routine });
      const response = await request(...update(user, routine));

      assert.equal(response.status, 200);
      assert.equal(response.body.name, "Renamed");
      const [saved] = await rows("routines", { id: routine });
      assert.deepEqual(saved, { ...before, name: "Renamed", description: "New" });
    });
  }

  for (const [name, user, routine] of [
    ["a client with an assigned routine", users.clientA, ids.routineA],
    ["staff of another gym", users.adminB, ids.routineA],
    ["staff without gym on an independent routine", users.adminNoGym, ids.routineSolo],
    ["another independent user", users.soloTwo, ids.routineSolo],
  ]) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(update(user, routine), 403, DENIED);
    });
  }

  for (const name of [undefined, "", "   ", 5]) {
    test(`rejects the name ${JSON.stringify(name)}`, async () => {
      await assertDenied(update(users.clientA, ids.routineOfClientA, { name }), 400, "Nombre de rutina es requerido");
    });
  }

  test("rejects a description that is not text", async () => {
    const body = { name: "Renamed", description: { a: 1 } };
    await assertDenied(update(users.clientA, ids.routineOfClientA, body), 400, "La descripción debe ser texto");
  });

  test("responds 404 for an unknown routine", async () => {
    await assertDenied(update(users.adminA, ids.gymA), 404, "Rutina no encontrada");
  });

  test("responds 404 when the routine is deleted at the same time", async () => {
    let pending;
    await sql.begin(async (tx) => {
      await tx`DELETE FROM routines WHERE id = ${ids.routineOfClientA}`;
      pending = request(...update(users.clientA, ids.routineOfClientA));
      await waitForLock(tx);
    });

    assert.deepEqual(await pending, { status: 404, body: { message: "Rutina no encontrada" } });
  });
});

describe("S12: delete routine still works", () => {
  // Rutinas sin asignaciones: borrar una rutina asignada pertenece a S18
  const allowed = [
    ["a trainer of the gym", users.trainerA, ids.routineOfClientA],
    ["the independent owner", users.soloOne, ids.routineSolo],
  ];
  for (const [name, user, routine] of allowed) {
    test(`is allowed for ${name}`, async () => {
      const response = await request("DELETE", `/api/routines/${routine}`, user);

      assert.deepEqual(response, { status: 200, body: { message: "Rutina eliminada" } });
      assert.deepEqual(await rows("routines", { id: routine }), []);
    });
  }

  test("is denied for an admin of another gym", async () => {
    await assertDenied(["DELETE", `/api/routines/${ids.routineA}`, users.adminB], 403, DENIED);
  });
});
