import assert from "node:assert/strict";
import { test } from "node:test";
import { request, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

test("S26: stored timestamps are read as UTC, whatever the server time zone is", async () => {
  await sql`UPDATE exercise_progress SET created_at = '2026-01-15 23:30:00' WHERE id = ${ids.progressA}`;

  const { body } = await request("GET", `/api/progress/client/${ids.profileA}`, users.clientA);

  assert.equal(body[0].created_at, "2026-01-15T23:30:00.000Z");
});

test("S25: a routine exercise includes the id of the latest record", async () => {
  const path = `/api/routines/${ids.routineA}/exercises`;

  const own = await request("GET", path, users.clientA);
  assert.equal(own.body[0].last_progress_id, ids.progressA);

  const staff = await request("GET", path, users.trainerA);
  assert.equal(staff.body[0].last_progress_id, null);
});
