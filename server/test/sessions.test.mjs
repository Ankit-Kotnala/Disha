import test from "node:test";
import assert from "node:assert/strict";
import { issueSession, verifySession } from "../lib/sessions.mjs";

test("account sessions require a valid signature", async () => {
  const key = new TextEncoder().encode("a-long-random-test-secret-with-32-bytes");
  const wrongKey = new TextEncoder().encode("a-different-long-test-secret-32-bytes");
  const token = await issueSession({ id: "google-user-1", name: "Learner", email: "", picture: "" }, key);
  assert.deepEqual(await verifySession(token, key), { id: "google-user-1", version: 0 });
  assert.equal(await verifySession(token, wrongKey), null);
  assert.equal(await verifySession(token + "invalid", key), null);
});
