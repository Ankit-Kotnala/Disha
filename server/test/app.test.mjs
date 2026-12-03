import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../lib/app.mjs";

const empty = {
  startedPaths: [], completedLessons: [], savedLessons: [],
  completedChallenges: [], completedProjects: [], projectChecks: {}, reflections: {},
};

function fixture() {
  const records = new Map();
  const app = createApp({
    allowedOrigins: ["https://example.org"],
    verifyGoogle: async (credential) => credential.startsWith("google:") ? { sub: credential.slice(7), name: "Learner" } : null,
    issueSession: async (user) => "session:" + user.id,
    verifySession: async (token) => token.startsWith("session:") ? { id: token.slice(8) } : null,
    store: {
      saveUser: async (identity) => ({ id: identity.sub, name: identity.name }),
      getProgress: async (id) => records.get(id) ?? { version: 0, progress: null },
      saveProgress: async (id, version, progress) => {
        const current = records.get(id) ?? { version: 0 };
        if (current.version !== version) return null;
        const saved = { version: version + 1, progress };
        records.set(id, saved);
        return { version: saved.version };
      },
    },
  });
  const call = (path, { method = "GET", token, body, origin = "https://example.org" } = {}) => app(new Request("https://api.example.org" + path, {
    method,
    headers: { Origin: origin, ...(token ? { Authorization: "Bearer " + token } : {}), ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  return { call };
}

test("Google identity is verified and origins are restricted", async () => {
  const { call } = fixture();
  assert.equal((await call("/api/auth", { method: "POST", body: { credential: "bad" } })).status, 401);
  const signedIn = await call("/api/auth", { method: "POST", body: { credential: "google:one" } });
  assert.equal(signedIn.status, 200);
  assert.equal((await signedIn.json()).token, "session:one");
  assert.equal((await call("/api/auth", { method: "POST", origin: "https://other.org", body: { credential: "google:one" } })).status, 403);
});

test("progress is private to each account and rejects stale updates", async () => {
  const { call } = fixture();
  assert.equal((await call("/api/progress")).status, 401);
  const progress = { ...empty, completedLessons: ["python-first-steps"] };
  const saved = await call("/api/progress", { method: "PUT", token: "session:one", body: { version: 0, progress } });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).version, 1);
  const other = await call("/api/progress", { token: "session:two" });
  assert.deepEqual(await other.json(), { version: 0, progress: null });
  const stale = await call("/api/progress", { method: "PUT", token: "session:one", body: { version: 0, progress: empty } });
  assert.equal(stale.status, 409);
  assert.deepEqual((await (await call("/api/progress", { token: "session:one" })).json()).progress, {
    ...progress,
    pathProgress: {},
    libraryProgress: {},
  });
});

test("invalid progress cannot overwrite a saved record", async () => {
  const { call } = fixture();
  const invalid = { ...empty, completedLessons: [5] };
  assert.equal((await call("/api/progress", { method: "PUT", token: "session:one", body: { version: 0, progress: invalid } })).status, 400);
  assert.deepEqual(await (await call("/api/progress", { token: "session:one" })).json(), { version: 0, progress: null });
});
