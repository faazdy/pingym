// El token solo vale mientras la cuenta y su gym sigan activos y sin cambios de permisos.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import bcrypt from "bcrypt";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const EXPIRED_SESSION = "Tu sesión ya no es válida. Inicia sesión de nuevo";
const INACTIVE_ACCOUNT = "Tu cuenta está desactivada. Habla con el administrador";
const INACTIVE_GYM = "Tu gimnasio está desactivado. Habla con su administrador";

const anyRequest = ["GET", "/api/exercises", users.trainerA];

describe("An existing token stops working when", () => {
  const cases = [
    ["the account is deactivated", () => sql`UPDATE users SET is_active = false WHERE id = ${ids.trainerA}`],
    ["the gym is deactivated", () => sql`UPDATE gyms SET is_active = false WHERE id = ${ids.gymA}`],
    ["the role changes", () => sql`UPDATE users SET role = 'client' WHERE id = ${ids.trainerA}`],
    ["the gym changes", () => sql`UPDATE users SET gym_id = ${ids.gymB} WHERE id = ${ids.trainerA}`],
    ["the account is deleted", () => sql`UPDATE routines SET trainer_id = NULL WHERE trainer_id = ${ids.trainerA}`
      .then(() => sql`DELETE FROM users WHERE id = ${ids.trainerA}`)],
  ];
  for (const [name, change] of cases) {
    test(name, async () => {
      assert.equal((await request(...anyRequest)).status, 200);
      await change();
      await assertDenied(anyRequest, 401, EXPIRED_SESSION);
    });
  }

  test("but accounts of other gyms keep working", async () => {
    await sql`UPDATE gyms SET is_active = false WHERE id = ${ids.gymA}`;
    assert.equal((await request("GET", "/api/exercises", users.trainerB)).status, 200);
    assert.equal((await request("GET", "/api/exercises", users.soloOne)).status, 200);
  });
});

describe("Login", () => {
  const login = async (password = "correct-password") => {
    await sql`UPDATE users SET password = ${await bcrypt.hash("correct-password", 4)} WHERE id = ${ids.trainerA}`;
    return request("POST", "/api/auth/login", {}, { email: "trainerA@test.local", password });
  };

  test("works for an active account", async () => {
    const { status, body } = await login();
    assert.equal(status, 200);
    assert.equal(body.user.role, "trainer");
  });

  test("rejects an inactive account", async () => {
    await sql`UPDATE users SET is_active = false WHERE id = ${ids.trainerA}`;
    assert.deepEqual(await login(), { status: 403, body: { message: INACTIVE_ACCOUNT } });
  });

  test("rejects an account of an inactive gym", async () => {
    await sql`UPDATE gyms SET is_active = false WHERE id = ${ids.gymA}`;
    assert.deepEqual(await login(), { status: 403, body: { message: INACTIVE_GYM } });
  });

  test("does not reveal the state to someone without the password", async () => {
    await sql`UPDATE users SET is_active = false WHERE id = ${ids.trainerA}`;
    assert.equal((await login("wrong")).status, 401);
  });
});

test("nobody can register in an inactive gym", async () => {
  await sql`UPDATE gyms SET is_active = false WHERE id = ${ids.gymA}`;
  const account = { name: "New", email: "new@test.local", password: "secret-password", gym: ids.gymA };

  assert.equal((await request("GET", `/api/auth/gym-info/${ids.gymA}`, {})).status, 404);
  assert.equal((await request("POST", "/api/auth/register", {}, account)).status, 400);
  assert.equal((await rows("users", { email: account.email })).length, 0);
});
