// Datos y acciones que usan las pantallas del staff.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, sql, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DAY_MS = 24 * 60 * 60 * 1000;
const dayFromNow = (days) => new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
const toDay = (value) => new Date(value).toISOString().slice(0, 10);

const addMembership = (start, end) => sql`
  INSERT INTO client_memberships (client_id, membership_id, start_date, end_date, status)
  VALUES (${ids.profileA}, ${ids.membershipA}, ${dayFromNow(start)}, ${dayFromNow(end)}, 'active')`;

describe("Deleting an account that used to be independent", () => {
  const deletions = [
    ["a client", "client", "/api/clients"],
    ["a trainer", "trainer", "/api/trainers"],
    ["a user", "client", "/api/auth/user"],
  ];
  for (const [name, role, path] of deletions) {
    test(`${name}: the private exercises do not reach the global catalog`, async () => {
      await sql`INSERT INTO exercises (name, created_by) VALUES ('Private', ${ids.soloTwo})`;
      await sql`UPDATE users SET gym_id = ${ids.gymA}, role = ${role} WHERE id = ${ids.soloTwo}`;

      assert.equal((await request("DELETE", `${path}/${ids.soloTwo}`, users.adminA)).status, 200);

      assert.equal((await rows("exercises", { name: "Private" })).length, 0);
    });
  }
});

describe("Client list", () => {
  const list = async () => {
    const response = await request("GET", `/api/clients/${ids.gymA}`, users.trainerA);
    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    return response.body[0];
  };

  test("an overdue membership does not count as current", async () => {
    const client = await list();

    assert.equal(client.membership_status, null);
    assert.equal(client.membership_name, null);
    assert.equal(client.days_remaining, null);
    assert.equal(client.locker_number, null);
    assert.equal(client.progress_count, 1);
  });

  test("includes the plan, the remaining days and the locker", async () => {
    await addMembership(-10, 20);
    await sql`INSERT INTO client_lockers (client_id, locker_id, start_date) VALUES (${ids.profileA}, ${ids.lockerA}, ${dayFromNow(0)})`;

    const client = await list();

    assert.equal(client.membership_name, "Monthly A");
    assert.equal(client.membership_duration_days, 30);
    assert.equal(client.membership_status, "active");
    assert.equal(client.days_remaining, 20);
    assert.equal(client.locker_number, 1);
  });

  test("a client with two active memberships appears once, with the longest", async () => {
    await addMembership(-10, 5);
    await addMembership(-10, 15);

    assert.equal((await list()).days_remaining, 15);
  });

  test("a released locker is not shown", async () => {
    await sql`INSERT INTO client_lockers (client_id, locker_id, start_date, end_date) VALUES (${ids.profileA}, ${ids.lockerA}, ${dayFromNow(-3)}, ${dayFromNow(-1)})`;

    assert.equal((await list()).locker_number, null);
  });
});

describe("Update client name and email", () => {
  const path = `/api/clients/detail/${ids.profileA}`;
  const profile = { phone: "555", address: null, eps: null, emergency_contact: null };

  test("admin updates the account together with the profile", async () => {
    const response = await request("PUT", path, users.adminA, { ...profile, name: " Ana Ruiz ", email: " ana@test.local " });

    assert.equal(response.status, 200);
    assert.equal(response.body.name, "Ana Ruiz");
    const [user] = await rows("users", { id: ids.clientA });
    assert.equal(user.name, "Ana Ruiz");
    assert.equal(user.email, "ana@test.local");
    assert.equal((await rows("clients_profile", { id: ids.profileA }))[0].phone, "555");
  });

  test("without name and email the account does not change", async () => {
    const [before] = await rows("users", { id: ids.clientA });
    const response = await request("PUT", path, users.adminA, profile);

    assert.equal(response.status, 200);
    assert.deepEqual((await rows("users", { id: ids.clientA }))[0], before);
  });

  const invalid = [
    ["an empty name", { name: "  ", email: "ana@test.local" }, 400, "Nombre y correo son requeridos"],
    ["an email without @", { name: "Ana", email: "ana" }, 400, "El correo no es válido"],
    ["an email in use", { name: "Ana", email: "clientB@test.local" }, 409, "El email ya está registrado"],
  ];
  for (const [name, account, status, message] of invalid) {
    test(`is rejected with ${name}`, async () => {
      await assertDenied(["PUT", path, users.adminA, { ...profile, ...account }], status, message);
    });
  }

  test("a trainer cannot update a client", async () => {
    await assertDenied(["PUT", path, users.trainerA, { ...profile, name: "X", email: "x@test.local" }], 403, "Acceso denegado. Se requiere rol admin");
  });

  test("does not touch the account of a client of another gym", async () => {
    const call = ["PUT", `/api/clients/detail/${ids.profileB}`, users.adminA, { ...profile, name: "X", email: "x@test.local" }];
    await assertDenied(call, 404, "Cliente no encontrado");
  });
});

describe("Membership start date", () => {
  const assign = (start_date) =>
    ["POST", "/api/memberships/assign", users.adminA, { client_id: ids.profileA, membership_id: ids.membershipA, start_date }];

  test("without a date it starts today", async () => {
    const response = await request(...assign());

    assert.equal(response.status, 201);
    assert.equal(toDay(response.body.start_date), dayFromNow(0));
    assert.equal(toDay(response.body.end_date), dayFromNow(30));
  });

  test("counts from the given date", async () => {
    const response = await request(...assign(dayFromNow(-5)));

    assert.equal(response.status, 201);
    assert.equal(toDay(response.body.start_date), dayFromNow(-5));
    assert.equal(toDay(response.body.end_date), dayFromNow(25));
  });

  test("a renewal can start when the current membership ends", async () => {
    await addMembership(-25, 5);
    const response = await request(...assign(dayFromNow(5)));

    assert.equal(response.status, 201);
    assert.equal(toDay(response.body.end_date), dayFromNow(35));
    const active = await rows("client_memberships", { client_id: ids.profileA, status: "active" });
    assert.deepEqual(active.map((row) => row.id), [response.body.id]);
  });

  const invalid = [
    ["an impossible date", "2026-02-31", "La fecha de inicio no es válida"],
    ["a date that is not text", 20260101, "La fecha de inicio no es válida"],
    ["a future date without a current membership", dayFromNow(3), "La membresía debe empezar hoy, antes, o cuando termine la actual"],
    ["a date that leaves it already expired", dayFromNow(-31), "Con esa fecha de inicio la membresía ya estaría vencida"],
  ];
  for (const [name, date, message] of invalid) {
    test(`is rejected with ${name}`, async () => {
      await assertDenied(assign(date), 400, message);
    });
  }
});

describe("Lockers with client and date", () => {
  const assign = (start_date) =>
    ["POST", "/api/lockers/assign", users.adminA, { client_id: ids.profileA, locker_id: ids.lockerA, start_date }];

  test("the list includes the client name", async () => {
    assert.equal((await request(...assign())).status, 201);
    const response = await request("GET", `/api/lockers/${ids.gymA}`, users.adminA);

    assert.equal(response.body[0].client_name, "clientA");
    assert.equal(toDay(response.body[0].assigned_at), dayFromNow(0));
  });

  test("a free locker has no client name", async () => {
    const response = await request("GET", `/api/lockers/${ids.gymA}`, users.adminA);
    assert.equal(response.body[0].client_name, null);
  });

  test("is assigned from the given date", async () => {
    const response = await request(...assign(dayFromNow(-4)));

    assert.equal(response.status, 201);
    assert.equal(toDay(response.body.assigned_at), dayFromNow(-4));
  });

  for (const [name, date] of [["an impossible date", "2026-13-01"], ["a future date", dayFromNow(3)]]) {
    test(`is rejected with ${name}`, async () => {
      await assertDenied(assign(date), 400, "La fecha debe ser hoy o un día anterior");
    });
  }
});

describe("Attendance between two moments", () => {
  const path = (from, to) => `/api/attendance/${ids.gymA}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  // Un día en Bogotá (UTC-5) va de las 05:00 a las 05:00 del día siguiente en UTC
  test("returns the entries of a local day, without the end moment", async () => {
    for (const moment of ["2026-03-10T04:59:59Z", "2026-03-10T05:00:00Z", "2026-03-11T04:59:59Z", "2026-03-11T05:00:00Z"]) {
      await sql`INSERT INTO attendance (gym_id, client_id, check_in) VALUES (${ids.gymA}, ${ids.profileA}, ${new Date(moment)})`;
    }
    const response = await request("GET", path("2026-03-10T00:00:00-05:00", "2026-03-11T00:00:00-05:00"), users.trainerA);

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.map((entry) => entry.check_in), ["2026-03-11T04:59:59.000Z", "2026-03-10T05:00:00.000Z"]);
    assert.equal(response.body[0].client_name, "clientA");
  });

  test("is rejected with an invalid moment", async () => {
    await assertDenied(["GET", path("ayer", "2026-03-11"), users.trainerA], 400, "from y to deben ser fechas válidas");
  });

  test("is denied for another gym", async () => {
    await assertDenied(["GET", path("2026-03-10", "2026-03-11"), users.adminB], 403, "Acceso denegado");
  });
});

describe("Posts", () => {
  test("include the role of the author", async () => {
    await request("POST", "/api/posts", users.trainerA, { title: "News" });
    const response = await request("GET", `/api/posts/gym/${ids.gymA}`, users.clientA);

    assert.equal(response.body[0].author_name, "trainerA");
    assert.equal(response.body[0].author_role, "trainer");
  });
});

describe("An email that only differs in case is already taken", () => {
  const account = { name: "New", email: "CLIENTB@test.local", password: "secret-password" };
  const calls = [
    ["public registration", ["POST", "/api/auth/register", {}, account]],
    ["registration by an admin", ["POST", "/api/auth/register-user", users.adminA, { ...account, role: "client" }]],
    ["a new trainer", ["POST", "/api/trainers", users.adminA, account]],
    ["editing a trainer", ["PUT", `/api/trainers/${ids.trainerA}`, users.adminA, account]],
    ["editing a client", ["PUT", `/api/clients/detail/${ids.profileA}`, users.adminA, { ...account, phone: "", address: "", eps: "", emergency_contact: "" }]],
    ["editing a user", ["PUT", `/api/auth/user/${ids.clientA}`, users.adminA, account]],
  ];
  for (const [name, call] of calls) {
    test(name, () => assertDenied(call, 409, "El email ya está registrado"));
  }

  test("but an account can keep or recase its own email", async () => {
    const edit = (email) => request("PUT", `/api/trainers/${ids.trainerA}`, users.adminA, { name: "T", email });
    assert.equal((await edit("trainerA@test.local")).status, 200);
    assert.equal((await edit("trainera@test.local")).status, 200);
  });
});

describe("Delete something in use", () => {
  test("a plan given to a client is kept", async () => {
    await assertDenied(["DELETE", `/api/memberships/${ids.membershipA}`, users.adminA], 409, "No se puede eliminar: hay clientes que tienen o tuvieron este plan");
  });

  test("a trainer with routines is kept", async () => {
    await assertDenied(["DELETE", `/api/trainers/${ids.trainerA}`, users.adminA], 409, "No se puede eliminar: tiene rutinas o noticias creadas");
  });

  test("a client with history is kept", async () => {
    await assertDenied(["DELETE", `/api/clients/${ids.clientA}`, users.adminA], 409, "No se puede eliminar: tiene progreso, asistencia o rutinas registradas");
  });

  test("a locker with history is kept", async () => {
    await sql`INSERT INTO client_lockers (client_id, locker_id, start_date, end_date) VALUES (${ids.profileA}, ${ids.lockerA}, ${dayFromNow(-3)}, ${dayFromNow(-1)})`;
    await assertDenied(["DELETE", `/api/lockers/${ids.lockerA}`, users.adminA], 409, "No se puede eliminar: el casillero ya se ha usado");
  });

  test("a trainer cannot take an email in use", async () => {
    const call = ["PUT", `/api/trainers/${ids.trainerA}`, users.adminA, { name: "T", email: "clientB@test.local" }];
    await assertDenied(call, 409, "El email ya está registrado");
  });
});
