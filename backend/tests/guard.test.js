import assert from "node:assert/strict";
import { test } from "node:test";
import { assertTestDatabaseUrl } from "./helpers/guard.js";

test("S14: accepts a local database ending in _test", () => {
  for (const url of [
    "postgresql://u:p@127.0.0.1:55432/pingym_test",
    "postgres://u:p@localhost/other_test",
  ]) {
    assert.equal(assertTestDatabaseUrl(url), url);
  }
});

test("S14: rejects any other database", () => {
  for (const url of [
    undefined,
    "",
    "not a url",
    "postgresql://u:p@db.example.com:5432/pingym_test",
    "postgresql://u:p@127.0.0.1.example.com/pingym_test",
    "postgresql://u:p@127.0.0.1,db.example.com/pingym_test",
    "postgresql://u:p@127.0.0.1:5432/pingym",
    "postgresql://u:p@127.0.0.1/pingym_test_backup",
    "postgresql://u:p@127.0.0.1/pingym_test?database=pingym",
    "postgresql://u:p@127.0.0.1/pingym?name=_test",
    "http://127.0.0.1/pingym_test",
  ]) {
    assert.throws(() => assertTestDatabaseUrl(url), /Pruebas abortadas/, String(url));
  }
});
