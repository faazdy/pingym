import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const DENIED = "Acceso denegado";
const OWN_DATA_ONLY = "Solo puedes acceder a tus propios datos";

describe("S7: assign membership", () => {
  const assign = (user, membership_id, client_id) =>
    ["POST", "/api/memberships/assign", user, { membership_id, client_id }];

  const cases = [
    ["membership and client of another gym", assign(users.adminA, ids.membershipB, ids.profileB)],
    ["a membership of another gym", assign(users.adminA, ids.membershipB, ids.profileA)],
    ["a client of another gym", assign(users.adminA, ids.membershipA, ids.profileB)],
    ["an independent client", assign(users.adminA, ids.membershipA, ids.profileSoloOne)],
    ["an admin without gym", assign(users.adminNoGym, ids.membershipNoGym, ids.profileSoloOne)],
  ];
  for (const [name, call] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(call, 403, DENIED);
    });
  }

  test("admin assigns a membership of the own gym", async () => {
    const response = await request(...assign(users.adminA, ids.membershipA, ids.profileA));

    assert.equal(response.status, 201);
    const [created] = await rows("client_memberships", { id: response.body.id });
    assert.equal(created.client_id, ids.profileA);
    assert.equal(created.status, "active");
  });
});

describe("S8: read client memberships", () => {
  const path = (profile) => `/api/memberships/client/${profile}`;

  // Todos los datos tienen una membresía vencida: la denegación no debe marcarla
  const cases = [
    ["another client of the same gym", { ...users.clientA, client_profile_id: ids.profileB }, ids.profileA, OWN_DATA_ONLY],
    ["a client of another gym", users.clientB, ids.profileA, OWN_DATA_ONLY],
    ["an admin of another gym", users.adminB, ids.profileA, DENIED],
    ["a trainer of another gym", users.trainerB, ids.profileA, DENIED],
    ["another independent user", users.soloTwo, ids.profileSoloOne, OWN_DATA_ONLY],
    ["an admin of a gym on an independent client", users.adminA, ids.profileSoloOne, DENIED],
    ["an admin without gym", users.adminNoGym, ids.profileSoloOne, DENIED],
    ["a trainer without gym", users.trainerNoGym, ids.profileSoloOne, DENIED],
  ];
  for (const [name, user, profile, message] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(["GET", path(profile), user], 403, message);
    });
  }

  const allowed = [
    ["the client", users.clientA, ids.profileA, ids.expiredMembershipA],
    ["an admin of the gym", users.adminA, ids.profileA, ids.expiredMembershipA],
    ["a trainer of the gym", users.trainerA, ids.profileA, ids.expiredMembershipA],
    ["the independent client", users.soloOne, ids.profileSoloOne, ids.expiredMembershipSolo],
  ];
  for (const [name, user, profile, membership] of allowed) {
    test(`is allowed for ${name} and expires the overdue membership`, async () => {
      const response = await request("GET", path(profile), user);

      assert.equal(response.status, 200);
      assert.deepEqual(response.body.map((row) => row.id), [membership]);
      assert.equal((await rows("client_memberships", { id: membership }))[0].status, "expired");
    });
  }
});
