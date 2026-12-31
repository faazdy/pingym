import assert from "node:assert/strict";
import { test } from "node:test";
import { getSslOption } from "../config/ssl.js";

const REMOTE_SSL = { rejectUnauthorized: false };

test("S2: local databases connect without SSL", () => {
  for (const host of ["localhost", "127.0.0.1", "[::1]"]) {
    assert.equal(getSslOption(`postgresql://u:p@${host}:5432/db`), false);
  }
});

test("S2: any other host keeps SSL", () => {
  for (const url of [
    "postgresql://u:p@db.example.com:5432/postgres",
    "postgresql://u:p@localhost.example.com:5432/db",
    "not a url",
    undefined,
  ]) {
    assert.deepEqual(getSslOption(url), REMOTE_SSL);
  }
});
