// Panel del superadmin: gimnasios, usuarios y otros superadmins.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import bcrypt from "bcrypt";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const API = "/api/superadmin";
const send = (method, path, body) => request(method, `${API}${path}`, users.superadmin, body);
const denied = (method, path, body, status, message) =>
  assertDenied([method, `${API}${path}`, users.superadmin, body], status, message);
const user = async (name) => (await rows("users", { id: ids[name] }))[0];
const newAccount = { name: "New Person", email: "New@Test.local", password: "secret-password" };

describe("Only a superadmin can use", () => {
  const endpoints = [
    ["GET", "/gyms"], ["GET", "/stats"], ["GET", "/users"], ["GET", "/superadmins"],
    ["POST", "/create-gym", {}], ["PUT", `/gyms/${ids.gymA}`, { name: "Mine" }], ["DELETE", `/gyms/${ids.gymB}`],
    ["PUT", `/users/${ids.adminA}`, { role: "admin" }], ["DELETE", `/users/${ids.clientB}`],
    ["POST", "/superadmins", newAccount], ["DELETE", `/superadmins/${ids.superadmin}`],
  ];
  for (const [method, path, body] of endpoints) {
    test(`${method} ${path.replace(/[0-9a-f-]{36}/, ":id")}`, async () => {
      for (const name of ["adminA", "trainerA", "clientA", "soloOne"]) {
        await assertDenied([method, `${API}${path}`, users[name], body], 403, "Acceso denegado. Se requiere rol superadmin");
      }
    });
  }
});

describe("Gyms", () => {
  test("lists each gym with its state and admin", async () => {
    await sql`UPDATE gyms SET is_active = false WHERE id = ${ids.gymB}`;

    const { body } = await send("GET", "/gyms");

    const gymB = body.find((gym) => gym.id === ids.gymB);
    assert.equal(gymB.is_active, false);
    assert.deepEqual(gymB.admin, { id: ids.adminB, name: "adminB", email: "adminB@test.local" });
    assert.equal((await send("GET", "/stats")).body.active_gyms, 1);
  });

  test("creates a gym with its admin", async () => {
    const response = await send("POST", "/create-gym", { gym: { name: " Gym C " }, admin: newAccount });

    assert.equal(response.status, 201);
    const [admin] = await rows("users", { email: "new@test.local" });
    assert.equal(admin.role, "admin");
    assert.equal(admin.gym_id, response.body.gym.id);
    assert.equal(response.body.gym.name, "Gym C");
    assert.equal("password" in response.body.admin, false);
  });

  test("rejects invalid data when creating a gym", async () => {
    const create = (gym, admin) => ({ gym, admin });
    await denied("POST", "/create-gym", create({}, newAccount), 400, "El nombre del gimnasio es requerido");
    await denied("POST", "/create-gym", create({ name: "C" }, { ...newAccount, email: "x" }), 400, "El correo no es válido");
    await denied("POST", "/create-gym", create({ name: "C" }, { ...newAccount, password: "short" }), 400, "La contraseña debe tener al menos 8 caracteres");
    await denied("POST", "/create-gym", create({ name: "Gym A" }, newAccount), 409, "Ya existe un gimnasio con ese nombre");
    await denied("POST", "/create-gym", create({ name: "C" }, { ...newAccount, email: "adminA@test.local" }), 409, "El email ya está registrado");
  });

  test("edits only the fields it receives", async () => {
    await sql`UPDATE gyms SET address = 'Street 1' WHERE id = ${ids.gymA}`;

    assert.equal((await send("PUT", `/gyms/${ids.gymA}`, { name: "Renamed", is_active: false })).status, 200);

    const [gym] = await rows("gyms", { id: ids.gymA });
    assert.equal(gym.name, "Renamed");
    assert.equal(gym.is_active, false);
    assert.equal(gym.address, "Street 1");
    assert.equal((await user("adminA")).role, "admin");
  });

  test("a trainer of the gym takes over as admin and the previous one becomes a trainer", async () => {
    assert.equal((await send("PUT", `/gyms/${ids.gymA}`, { admin_id: ids.trainerA })).status, 200);

    assert.equal((await user("trainerA")).role, "admin");
    assert.equal((await user("adminA")).role, "trainer");
    assert.equal((await user("adminA")).gym_id, ids.gymA);
    assert.equal((await user("adminB")).role, "admin");
  });

  test("a new admin replaces the previous one", async () => {
    assert.equal((await send("PUT", `/gyms/${ids.gymA}`, { admin: newAccount })).status, 200);

    const [admin] = await rows("users", { email: "new@test.local" });
    assert.equal(admin.role, "admin");
    assert.equal(admin.gym_id, ids.gymA);
    assert.equal(await bcrypt.compare(newAccount.password, admin.password), true);
    assert.equal((await user("adminA")).role, "trainer");
  });

  test("rejects an invalid edit without changing anything", async () => {
    const path = `/gyms/${ids.gymA}`;
    const notStaff = "El administrador debe ser del equipo de este gimnasio";
    await denied("PUT", path, { name: " " }, 400, "El nombre del gimnasio es requerido");
    await denied("PUT", path, { name: "Gym B" }, 409, "Ya existe un gimnasio con ese nombre");
    await denied("PUT", path, { is_active: "no" }, 400, "El estado debe ser verdadero o falso");
    await denied("PUT", path, { name: "Other", admin_id: ids.adminB }, 400, notStaff);
    await denied("PUT", path, { admin_id: ids.clientA }, 400, notStaff);
    await denied("PUT", path, { admin: { ...newAccount, email: "adminB@test.local" } }, 409, "El email ya está registrado");
    await denied("PUT", `/gyms/${ids.routineA}`, { name: "Other" }, 404, "Gimnasio no encontrado");
    await denied("PUT", "/gyms/not-an-id", { name: "Other" }, 404, "Gimnasio no encontrado");
  });
});

describe("Deleting a gym", () => {
  test("removes its people and all their data, and nothing from anyone else", async () => {
    await sql`INSERT INTO posts (gym_id, title, author_id) VALUES (${ids.gymA}, 'A', ${ids.adminA}), (${ids.gymB}, 'B', ${ids.adminB})`;
    await sql`INSERT INTO attendance (gym_id, client_id) VALUES (${ids.gymA}, ${ids.profileA}), (${ids.gymB}, ${ids.profileB})`;
    await sql`INSERT INTO client_lockers (client_id, locker_id) VALUES (${ids.profileA}, ${ids.lockerA})`;

    assert.equal((await send("DELETE", `/gyms/${ids.gymA}`)).status, 200);

    for (const table of ["users", "clients_profile", "memberships", "lockers", "routines", "posts", "attendance"]) {
      assert.equal((await rows(table, { gym_id: ids.gymA })).length, 0, table);
    }
    assert.equal((await rows("exercise_progress", { client_id: ids.profileA })).length, 0);
    for (const table of ["users", "clients_profile", "memberships", "lockers", "routines", "posts", "attendance"]) {
      assert.notEqual((await rows(table, { gym_id: ids.gymB })).length, 0, table);
    }
    assert.equal((await rows("exercise_progress", { client_id: ids.profileSoloOne })).length, 1);
    assert.equal((await rows("exercises", { id: ids.exercise })).length, 1);
  });

  test("keeps the history of someone who had already left", async () => {
    const [exercise] = await sql`INSERT INTO exercises (name, created_by, gym_id) VALUES ('Gym lift', ${ids.trainerA}, ${ids.gymA}) RETURNING id`;
    await sql`INSERT INTO exercise_progress (client_id, exercise_id, weight) VALUES (${ids.profileSoloOne}, ${exercise.id}, 30)`;

    assert.equal((await send("DELETE", `/gyms/${ids.gymA}`)).status, 200);

    assert.equal((await rows("exercise_progress", { exercise_id: exercise.id })).length, 1);
    // Pasa a ser un ejercicio propio, no del catálogo global
    const [kept] = await rows("exercises", { id: exercise.id });
    assert.equal(kept.gym_id, null);
    assert.equal(kept.created_by, ids.soloOne);
  });

  test("an exercise used in a routine of another gym passes to that gym", async () => {
    const [exercise] = await sql`INSERT INTO exercises (name, gym_id) VALUES ('Gym lift', ${ids.gymA}) RETURNING id`;
    await sql`UPDATE routines SET trainer_id = NULL WHERE id = ${ids.routineB}`;
    await sql`INSERT INTO routine_exercises (routine_id, exercise_id) VALUES (${ids.routineB}, ${exercise.id})`;

    assert.equal((await send("DELETE", `/gyms/${ids.gymA}`)).status, 200);

    const [kept] = await rows("exercises", { id: exercise.id });
    assert.equal(kept.gym_id, ids.gymB);
    assert.equal(kept.created_by, null);
  });

  test("waits for someone who is leaving at that moment and keeps their progress", async () => {
    let deletion;
    await sql.begin(async (tx) => {
      await tx`UPDATE users SET gym_id = NULL WHERE id = ${ids.clientA}`;
      await tx`UPDATE clients_profile SET gym_id = NULL WHERE id = ${ids.profileA}`;
      deletion = send("DELETE", `/gyms/${ids.gymA}`);
      await sleep(300); // el borrado ya está en marcha cuando se confirma la salida
    });

    assert.equal((await deletion).status, 200);
    assert.notEqual(await user("clientA"), undefined);
    assert.equal((await rows("exercise_progress", { client_id: ids.profileA })).length, 1);
  });

  test("never removes a superadmin linked to the gym by hand", async () => {
    await sql`UPDATE users SET gym_id = ${ids.gymA} WHERE id = ${ids.superadmin}`;
    const linked = { ...users.superadmin, gym_id: ids.gymA };

    assert.equal((await request("PUT", `${API}/gyms/${ids.gymA}`, linked, { is_active: false })).status, 200);
    assert.equal((await request("DELETE", `${API}/gyms/${ids.gymA}`, linked)).status, 200);

    assert.equal((await user("superadmin")).gym_id, null);
  });

  test("answers 404 when it does not exist", async () => {
    await denied("DELETE", `/gyms/${ids.routineA}`, undefined, 404, "Gimnasio no encontrado");
    await denied("DELETE", "/gyms/not-an-id", undefined, 404, "Gimnasio no encontrado");
  });
});

describe("Users", () => {
  test("lists everyone but the superadmins, without passwords", async () => {
    const { body } = await send("GET", "/users");

    assert.equal(body.some((item) => item.role === "superadmin"), false);
    const client = body.find((item) => item.id === ids.clientA);
    assert.equal(client.gym_name, "Gym A");
    assert.equal(client.is_active, true);
    assert.equal("password" in client, false);
  });

  test("edits the personal data, the state and the password", async () => {
    const changes = { name: "Ana", email: "ana@test.local", phone: "300", is_active: false, password: "another-password" };

    const response = await send("PUT", `/users/${ids.clientA}`, changes);

    assert.equal(response.status, 200);
    assert.equal("password" in response.body, false);
    const saved = await user("clientA");
    assert.equal(saved.name, "Ana");
    assert.equal(saved.is_active, false);
    assert.equal(saved.gym_id, ids.gymA);
    assert.equal(await bcrypt.compare(changes.password, saved.password), true);
    assert.equal((await rows("clients_profile", { id: ids.profileA }))[0].phone, "300");
  });

  test("a client who becomes independent gives back the locker, the plan and the gym routines", async () => {
    await sql`INSERT INTO client_lockers (client_id, locker_id, start_date) VALUES (${ids.profileA}, ${ids.lockerA}, '2026-01-01')`;
    await sql`UPDATE lockers SET status = 'occupied' WHERE id = ${ids.lockerA}`;

    assert.equal((await send("PUT", `/users/${ids.clientA}`, { role: "client", gym_id: null })).status, 200);

    assert.equal((await user("clientA")).gym_id, null);
    assert.equal((await rows("clients_profile", { id: ids.profileA }))[0].gym_id, null);
    assert.equal((await rows("lockers", { id: ids.lockerA }))[0].status, "available");
    assert.notEqual((await rows("client_lockers", { client_id: ids.profileA }))[0].end_date, null);
    assert.equal((await rows("client_memberships", { id: ids.expiredMembershipA }))[0].status, "expired");
    assert.equal((await rows("client_routines", { client_id: ids.profileA })).length, 0);
    // Conserva lo suyo: su rutina y su progreso
    assert.equal((await rows("routines", { id: ids.routineOfClientA }))[0].gym_id, null);
    assert.equal((await rows("exercise_progress", { client_id: ids.profileA })).length, 1);
  });

  test("a client who changes gym loses the permission over the exercises of the previous one", async () => {
    const [exercise] = await sql`INSERT INTO exercises (name, created_by, gym_id) VALUES ('Shared', ${ids.clientA}, ${ids.gymA}) RETURNING id`;

    await send("PUT", `/users/${ids.clientA}`, { gym_id: ids.gymB });

    const moved = { ...users.clientA, gym_id: ids.gymB };
    assert.equal((await request("PUT", `/api/exercises/${exercise.id}`, moved, { name: "Hacked" })).status, 403);
    assert.equal((await rows("exercises", { id: exercise.id }))[0].name, "Shared");
  });

  test("an own routine that others use stays in the gym, without the one who leaves", async () => {
    const [other] = await sql`INSERT INTO clients_profile (gym_id) VALUES (${ids.gymA}) RETURNING id`;
    for (const client of [ids.profileA, other.id]) {
      await sql`INSERT INTO client_routines (client_id, routine_id) VALUES (${client}, ${ids.routineOfClientA})`;
    }

    await send("PUT", `/users/${ids.clientA}`, { gym_id: ids.gymB });

    const [routine] = await rows("routines", { id: ids.routineOfClientA });
    assert.equal(routine.gym_id, ids.gymA);
    assert.equal(routine.trainer_id, null);
    assert.equal((await rows("client_routines", { client_id: ids.profileA })).length, 0);
    assert.equal((await rows("client_routines", { client_id: other.id })).length, 1);
  });

  test("the same gym written in uppercase is not a change of gym", async () => {
    const [gym] = await sql`INSERT INTO gyms (name) VALUES ('Hex') RETURNING id`;
    await sql`UPDATE users SET gym_id = ${gym.id} WHERE id = ${ids.trainerA}`;
    await sql`UPDATE routines SET gym_id = ${gym.id} WHERE id = ${ids.routineA}`;

    assert.equal((await send("PUT", `/users/${ids.trainerA}`, { gym_id: gym.id.toUpperCase() })).status, 200);

    assert.equal((await rows("routines", { id: ids.routineA }))[0].trainer_id, ids.trainerA);
  });

  test("a trainer who changes gym leaves the routines and loses the permission to edit them", async () => {
    assert.equal((await send("PUT", `/users/${ids.trainerA}`, { role: "trainer", gym_id: ids.gymB })).status, 200);

    assert.equal((await user("trainerA")).gym_id, ids.gymB);
    const [routine] = await rows("routines", { id: ids.routineA });
    assert.equal(routine.gym_id, ids.gymA);
    assert.equal(routine.trainer_id, null);
  });

  test("a client who becomes a trainer is no longer listed as a client", async () => {
    await send("PUT", `/users/${ids.clientA}`, { role: "trainer", gym_id: ids.gymA });

    assert.deepEqual((await request("GET", `/api/clients/${ids.gymA}`, users.adminA)).body, []);
    assert.equal((await rows("exercise_progress", { client_id: ids.profileA })).length, 1);
  });

  test("a trainer who becomes a client gets a profile", async () => {
    await send("PUT", `/users/${ids.trainerA}`, { role: "client", gym_id: ids.gymB, phone: "301" });

    const [profile] = await rows("clients_profile", { user_id: ids.trainerA });
    assert.equal(profile.gym_id, ids.gymB);
    assert.equal(profile.phone, "301");
  });

  test("rejects an invalid edit without changing anything", async () => {
    const path = `/users/${ids.clientA}`;
    await denied("PUT", path, { name: "" }, 400, "Nombre y correo son requeridos");
    await denied("PUT", path, { email: "ADMINB@test.local" }, 409, "El email ya está registrado");
    await denied("PUT", path, { password: "short" }, 400, "La contraseña debe tener al menos 8 caracteres");
    await denied("PUT", path, { is_active: 0 }, 400, "El estado debe ser verdadero o falso");
    await denied("PUT", path, { role: "superadmin" }, 400, "Rol inválido");
    await denied("PUT", path, { role: "trainer", gym_id: null }, 400, "Elige el gimnasio de esta persona");
    await denied("PUT", path, { gym_id: ids.routineA }, 400, "Gimnasio no encontrado");
    await denied("PUT", `/users/${ids.superadmin}`, { name: "Other" }, 404, "Usuario no encontrado");
    await denied("PUT", "/users/not-an-id", { name: "Other" }, 404, "Usuario no encontrado");
  });

  test("deletes a user without history and frees the locker", async () => {
    await sql`DELETE FROM exercise_progress WHERE client_id = ${ids.profileA}`;
    await sql`DELETE FROM routines WHERE trainer_id = ${ids.clientA}`;
    await sql`INSERT INTO client_lockers (client_id, locker_id) VALUES (${ids.profileA}, ${ids.lockerA})`;
    await sql`UPDATE lockers SET status = 'occupied' WHERE id = ${ids.lockerA}`;

    assert.equal((await send("DELETE", `/users/${ids.clientA}`)).status, 200);

    assert.equal(await user("clientA"), undefined);
    assert.equal((await rows("lockers", { id: ids.lockerA }))[0].status, "available");
  });

  test("the private exercises of a deleted user do not reach the global catalog", async () => {
    await sql`INSERT INTO exercises (name, created_by) VALUES ('Private', ${ids.soloTwo})`;

    assert.equal((await send("DELETE", `/users/${ids.soloTwo}`)).status, 200);

    assert.equal((await rows("exercises", { name: "Private" })).length, 0);
  });

  test("does not delete someone with history, or a superadmin", async () => {
    const hasHistory = "No se puede eliminar: tiene rutinas, progreso, asistencia o noticias. Desactiva la cuenta";
    await denied("DELETE", `/users/${ids.clientA}`, undefined, 409, hasHistory);
    await denied("DELETE", `/users/${ids.trainerA}`, undefined, 409, hasHistory);
    await denied("DELETE", `/users/${ids.superadmin}`, undefined, 404, "Usuario no encontrado");
    await denied("DELETE", "/users/not-an-id", undefined, 404, "Usuario no encontrado");
  });
});

describe("Superadmins", () => {
  test("adds one who can use the panel, and removes the access", async () => {
    const created = await send("POST", "/superadmins", newAccount);
    assert.equal(created.status, 201);
    assert.equal("password" in created.body, false);
    const other = { id: created.body.id, role: "superadmin", gym_id: null, client_profile_id: null };
    const list = await request("GET", `${API}/superadmins`, other);
    assert.deepEqual(list.body.map((item) => item.email), ["superadmin@test.local", "new@test.local"]);
    assert.equal("password" in list.body[0], false);

    assert.equal((await send("DELETE", `/superadmins/${other.id}`)).status, 200);

    assert.equal((await request("GET", `${API}/superadmins`, other)).status, 401);
  });

  test("nobody removes their own access", async () => {
    await denied("DELETE", `/superadmins/${ids.superadmin}`, undefined, 409, "No puedes quitarte el acceso a ti mismo");
  });

  test("two superadmins removing each other at once leave one", async () => {
    const { body } = await send("POST", "/superadmins", newAccount);
    const other = { id: body.id, role: "superadmin", gym_id: null, client_profile_id: null };

    await Promise.all([
      send("DELETE", `/superadmins/${other.id}`),
      request("DELETE", `${API}/superadmins/${ids.superadmin}`, other),
    ]);

    assert.equal((await rows("users", { role: "superadmin" })).length, 1);
  });

  test("rejects invalid data and other accounts", async () => {
    await denied("POST", "/superadmins", { ...newAccount, password: "" }, 400, "La contraseña debe tener al menos 8 caracteres");
    await denied("POST", "/superadmins", { ...newAccount, email: "adminA@test.local" }, 409, "El email ya está registrado");
    await denied("DELETE", `/superadmins/${ids.adminA}`, undefined, 404, "Superadmin no encontrado");
  });
});
