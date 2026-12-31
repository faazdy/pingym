import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, describe, test } from "node:test";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const NOT_FOUND = "Ejercicio no encontrado";
const DENIED = "Acceso denegado";

const uuid = (number) => `00000000-0000-4000-9000-${String(number).padStart(12, "0")}`;
const extra = {
  ownTrainerA: uuid(1),
  gymA: uuid(2),
  gymB: uuid(3),
  ownSoloOne: uuid(4),
  ownSoloTwo: uuid(5),
  missing: uuid(99),
};

// Catálogo adicional: se inserta después de los datos comunes
beforeEach(async () => {
  const exercise = (name, creator, gym = null) =>
    ({ id: extra[name], name, created_by: ids[creator], gym_id: gym && ids[gym] });
  await sql`INSERT INTO exercises ${sql([
    exercise("ownTrainerA", "trainerA"),
    exercise("gymA", "adminA", "gymA"),
    exercise("gymB", "adminB", "gymB"),
    exercise("ownSoloOne", "soloOne"),
    exercise("ownSoloTwo", "soloTwo"),
  ])}`;
});

const createRoutine = (user, exerciseIds, fields = {}) => [
  "POST", "/api/routines", user,
  { name: "New", exercises: exerciseIds.map((exercise_id) => ({ exercise_id, sets: 3 })), ...fields },
];
const addExercise = (user, routine, exercise_id) =>
  ["POST", `/api/routines/${routine}/exercises`, user, { exercise_id }];
const record = (user, client_id, exercise_id) =>
  ["POST", "/api/progress", user, { client_id, exercise_id, weight: 10 }];

const viewers = [
  {
    name: "trainerA",
    routine: ids.routineA,
    profile: ids.profileA,
    visible: { global: ids.exercise, own: extra.ownTrainerA, "of the gym": extra.gymA },
    hidden: {
      "of another gym": extra.gymB,
      "of an independent user": extra.ownSoloOne,
      missing: extra.missing,
      "with a malformed id": "not-a-uuid",
    },
  },
  {
    name: "soloOne",
    routine: ids.routineSolo,
    profile: ids.profileSoloOne,
    visible: { global: ids.exercise, own: extra.ownSoloOne },
    hidden: {
      "of a gym": extra.gymA,
      "of another independent user": extra.ownSoloTwo,
      missing: extra.missing,
    },
  },
];

describe("S16: exercise visibility", () => {
  for (const { name, routine, profile, visible, hidden } of viewers) {
    const user = users[name];

    for (const [label, exercise] of Object.entries(visible)) {
      test(`${name} can use an exercise ${label}`, async () => {
        const created = await request(...createRoutine(user, [exercise]));
        const added = await request(...addExercise(user, routine, exercise));
        const recorded = await request(...record(user, profile, exercise));

        assert.deepEqual([created.status, added.status, recorded.status], [201, 201, 201]);
        const entries = await rows("routine_exercises", { routine_id: created.body.id });
        assert.deepEqual(entries.map((row) => row.exercise_id), [exercise]);
      });
    }

    for (const [label, exercise] of Object.entries(hidden)) {
      test(`${name} cannot create a routine with an exercise ${label}`, async () => {
        await assertDenied(createRoutine(user, [ids.exercise, exercise]), 404, NOT_FOUND);
      });

      test(`${name} cannot add an exercise ${label}`, async () => {
        await assertDenied(addExercise(user, routine, exercise), 404, NOT_FOUND);
      });

      test(`${name} cannot record progress on an exercise ${label}`, async () => {
        await assertDenied(record(user, profile, exercise), 404, NOT_FOUND);
      });
    }
  }

  test("an array item without exercise_id is rejected without creating the routine", async () => {
    for (const item of [{ sets: 3 }, null]) {
      const call = ["POST", "/api/routines", users.soloOne, { name: "New", exercises: [item] }];
      await assertDenied(call, 404, NOT_FOUND);
    }
  });

  test("each exercise keeps its own targets, and missing ones stay empty", async () => {
    const response = await request("POST", "/api/routines", users.soloOne, {
      name: "Targets",
      exercises: [
        { exercise_id: ids.exercise, sets: 4, reps: 8, suggested_weight: 62.5 },
        { exercise_id: ids.exercise, sets: 3 },
      ],
    });

    assert.equal(response.status, 201);
    const saved = await rows("routine_exercises", { routine_id: response.body.id });
    const targets = saved.map(({ sets, reps, suggested_weight }) => [sets, reps, suggested_weight]);
    assert.deepEqual(targets.sort((a, b) => b[0] - a[0]), [[4, 8, "62.5"], [3, null, null]]);
  });

  test("the same exercise can be repeated, in any letter case", async () => {
    const repeated = [extra.gymA, extra.gymA, extra.gymA.toUpperCase()];
    const response = await request(...createRoutine(users.trainerA, repeated));

    assert.equal(response.status, 201);
    assert.equal((await rows("routine_exercises", { routine_id: response.body.id })).length, 3);
  });

  test("a failing insert does not leave the routine created", async () => {
    const exercises = [{ exercise_id: ids.exercise }, { exercise_id: ids.exercise, sets: "many" }];
    const before = await rows("routines", { name: "New" });

    const response = await request("POST", "/api/routines", users.soloOne, { name: "New", exercises });

    assert.equal(response.status, 500);
    assert.deepEqual(await rows("routines", { name: "New" }), before);
  });

  // El error del ejercicio va después del 400 y de los errores de rutina o cliente
  const precedence = [
    ["missing name", createRoutine(users.soloOne, [extra.missing], { name: "" }), 400, "Nombre de rutina es requerido"],
    ["a foreign trainer_id", createRoutine(users.clientA, [extra.missing], { trainer_id: ids.trainerB }), 403, DENIED],
    ["a missing routine", addExercise(users.soloOne, extra.missing, extra.missing), 404, "Rutina no encontrada"],
    ["a foreign routine", addExercise(users.soloOne, ids.routineA, extra.missing), 403, DENIED],
    ["a foreign client", record(users.trainerB, ids.profileA, extra.missing), 403, DENIED],
  ];
  for (const [name, call, status, message] of precedence) {
    test(`${name} is reported before the exercise`, async () => {
      await assertDenied(call, status, message);
    });
  }
});

describe("S19: routine exercise catalog", () => {
  for (const name of ["trainerA", "clientA", "soloOne", "adminNoGym"]) {
    test(`returns the same as /api/exercises for ${name}`, async () => {
      const catalog = await request("GET", "/api/exercises", users[name]);
      const response = await request("GET", "/api/routines/exercises", users[name]);

      assert.equal(response.status, 200);
      assert.deepEqual(response, catalog);
      assert.ok(response.body.some((row) => row.id === ids.exercise));
    });
  }
});

describe("S20: last progress in routine exercises", () => {
  const read = (user, routine) => request("GET", `/api/routines/${routine}/exercises`, user);
  const last = (row) => [row.last_weight, row.last_reps, row.last_recorded_at];
  const addProgress = (client_id, weight, reps, created_at) => sql`
    INSERT INTO exercise_progress (client_id, exercise_id, weight, reps, created_at)
    VALUES (${client_id}, ${ids.exercise}, ${weight}, ${reps}, ${created_at})
  `;

  test("returns the latest record of the own client only", async () => {
    await addProgress(ids.profileA, 70, 5, "2099-01-02");
    await addProgress(ids.profileA, 60, 6, "2099-01-01");
    await addProgress(ids.profileB, 200, 1, "2099-12-31");

    const response = await read(users.clientA, ids.routineA);
    const history = await request("GET", `/api/progress/client/${ids.profileA}`, users.clientA);

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert.deepEqual(last(response.body[0]), ["70", 5, history.body[0].created_at]);
  });

  test("keeps the other fields, the order and the number of rows", async () => {
    await request(...addExercise(users.soloOne, ids.routineSolo, extra.ownSoloOne));
    await addProgress(ids.profileSoloOne, 45, null, "2099-01-01");

    const { body } = await read(users.soloOne, ids.routineSolo);
    const stored = await sql`
      SELECT re.*, e.name AS exercise_name, e.muscle_group, e.description AS exercise_description
      FROM routine_exercises re JOIN exercises e ON re.exercise_id = e.id
      WHERE re.routine_id = ${ids.routineSolo} ORDER BY re.sort_order
    `;

    assert.deepEqual(
      body.map(({ last_progress_id, last_weight, last_reps, last_recorded_at, ...fields }) => fields),
      [...stored],
    );
    const added = body.find((row) => row.exercise_id === extra.ownSoloOne);
    assert.deepEqual(last(added), [null, null, null]);
    const squat = body.find((row) => row.id === ids.entrySolo);
    assert.deepEqual([squat.last_weight, squat.last_reps], ["45", null]);
  });

  test("lists the exercises in the order they were added", async () => {
    const createdIds = Array.from({ length: 6 }, () => randomUUID());
    await sql`INSERT INTO exercises ${sql(createdIds.map((id) => ({ id, name: id })))}`;
    const [added, ...initial] = createdIds;

    const { body: routine } = await request("POST", "/api/routines", users.soloOne, {
      name: "Ordered",
      exercises: initial.map((exercise_id) => ({ exercise_id })),
    });
    await request(...addExercise(users.soloOne, routine.id, added));

    const { body } = await read(users.soloOne, routine.id);
    assert.deepEqual(body.map((row) => row.exercise_id), [...initial, added]);
  });

  test("returns nulls when the client has no records", async () => {
    const { body } = await read(users.clientB, ids.routineB);

    assert.deepEqual(body.map(last), [[null, null, null]]);
  });

  test("returns nulls for staff without client profile", async () => {
    const { body } = await read(users.trainerA, ids.routineA);

    assert.deepEqual(body.map(last), [[null, null, null]]);
  });
});
