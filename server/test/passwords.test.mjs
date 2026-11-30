import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, validNewPassword, verifyPassword } from "../lib/passwords.mjs";

test("passwords are salted and verified, including Unicode", async () => {
  const password = "correct horse 🔐 battery staple";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.ok(await verifyPassword(password, first));
  assert.equal(await verifyPassword("wrong password", first), false);
  assert.equal(await verifyPassword(password, "malformed"), false);
});

test("new passwords are long enough and bounded", () => {
  assert.equal(validNewPassword("too short"), false);
  assert.equal(validNewPassword("a".repeat(15)), true);
  assert.equal(validNewPassword("a".repeat(257)), false);
  assert.equal(validNewPassword("🔐".repeat(257)), false);
});
