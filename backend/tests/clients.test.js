import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { assertDenied, request, rows, useTestApp } from "./helpers/app.js";
import { ids, users } from "./helpers/fixtures.js";

useTestApp();

const NOT_FOUND = "Cliente no encontrado";
const profileData = { phone: "555", address: "Street 2", eps: "EPS", emergency_contact: "Ana" };

describe("S5: update client profile", () => {
  const cases = [
    ["a client of another gym", users.adminA, ids.profileB],
    ["an independent client", users.adminA, ids.profileSoloOne],
    ["an independent client by an admin without gym", users.adminNoGym, ids.profileSoloOne],
  ];
  for (const [name, user, profile] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(["PUT", `/api/clients/detail/${profile}`, user, profileData], 404, NOT_FOUND);
    });
  }

  test("admin updates a client of the own gym", async () => {
    const response = await request("PUT", `/api/clients/detail/${ids.profileA}`, users.adminA, profileData);

    assert.equal(response.status, 200);
    const [profile] = await rows("clients_profile", { id: ids.profileA });
    assert.equal(profile.phone, "555");
    assert.equal(profile.emergency_contact, "Ana");
  });
});

describe("S5: delete client", () => {
  const cases = [
    ["a client of another gym", users.adminA, ids.clientB],
    ["an independent client", users.adminA, ids.soloOne],
    ["an independent client by an admin without gym", users.adminNoGym, ids.soloOne],
    ["a user of the own gym who is not a client", users.adminA, ids.trainerA],
  ];
  for (const [name, user, target] of cases) {
    test(`is denied for ${name}`, async () => {
      await assertDenied(["DELETE", `/api/clients/${target}`, user], 404, NOT_FOUND);
    });
  }

  test("admin deletes a client of the own gym", async () => {
    // Sin progreso ni rutinas propias: esas claves foráneas pertenecen a S18
    const response = await request("DELETE", `/api/clients/${ids.clientB}`, users.adminB);

    assert.equal(response.status, 200);
    assert.deepEqual(await rows("users", { id: ids.clientB }), []);
    assert.deepEqual(await rows("clients_profile", { id: ids.profileB }), []);
  });
});
