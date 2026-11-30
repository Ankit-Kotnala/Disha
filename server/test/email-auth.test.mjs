import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../lib/app.mjs";
import { createEmailAuth, normalizeEmail } from "../lib/email-auth.mjs";

function fixture() {
  const users = new Map(), tokens = new Map(), emails = [];
  let time = Date.parse("2026-11-30T00:00:00Z"), limited = false;
  const store = {
    async allowAuthAttempt() { return !limited; },
    async allowTokenAttempt() { return !limited; },
    async saveEmailToken(token) { tokens.set(token.id, token); },
    async findEmailToken(id, purpose, now) { const token = tokens.get(id); return token?.purpose === purpose && token.expiresAt > now ? token : null; },
    async consumeEmailToken(id, purpose, now) { const token = await this.findEmailToken(id, purpose, now); if (token) tokens.delete(id); return token; },
    async findEmailUser(email) { return users.get(email) ?? null; },
    async createEmailUser(email, passwordHash) {
      if (users.has(email)) return null;
      const user = { id: "email:" + email, name: "", email, picture: "", passwordHash, sessionVersion: 0 };
      users.set(email, user); return user;
    },
    async resetEmailPassword(email, passwordHash, version) { const user = users.get(email); if (!user || user.sessionVersion !== version) return false; user.passwordHash = passwordHash; user.sessionVersion++; return true; },
    async sessionValid(session) { const user = [...users.values()].find((item) => item.id === session.id); return Boolean(user && user.sessionVersion === session.version); },
    async getProgress() { return { version: 0, progress: null }; },
  };
  const issueSession = async (user) => `${user.id}|${user.sessionVersion}`;
  const emailAuth = createEmailAuth({ store, issueSession, sendEmail: async (message) => emails.push(message), now: () => time });
  const app = createApp({
    allowedOrigins: ["https://example.org"], emailAuth, store, issueSession,
    verifyGoogle: async () => null,
    verifySession: async (value) => { const [id, version] = value.split("|"); return { id, version: Number(version) }; },
  });
  const call = (action, body = {}) => app(new Request("https://api.example.org/api/auth", {
    method: "POST", headers: { Origin: "https://example.org", "Content-Type": "application/json" }, body: JSON.stringify({ action, ...body }),
  }));
  const progress = (token) => app(new Request("https://api.example.org/api/progress", { headers: { Origin: "https://example.org", Authorization: `Bearer ${token}` } }));
  return { call, progress, emails, users, tokens, advance: (ms) => { time += ms; }, limit: () => { limited = true; } };
}

test("email signup verifies mailbox ownership and permits sign-in without leaking password hashes", async () => {
  const { call, emails, users } = fixture();
  assert.equal((await call("email-register", { email: " Learner@Example.org " })).status, 202);
  assert.equal(users.size, 0);
  assert.equal(emails[0].email, "learner@example.org");
  const password = "a sufficiently long password";
  const finish = await call("email-complete", { token: emails[0].token, password });
  assert.equal(finish.status, 200);
  const session = await finish.json();
  assert.equal(session.user.email, "learner@example.org");
  assert.equal(JSON.stringify(session).includes(password), false);
  assert.equal("passwordHash" in session.user, false);
  assert.equal((await call("email-complete", { token: emails[0].token, password })).status, 400);
  assert.equal((await call("email-login", { email: "learner@example.org", password })).status, 200);
  const wrong = await call("email-login", { email: "learner@example.org", password: "wrong" });
  const missing = await call("email-login", { email: "missing@example.org", password: "wrong" });
  assert.equal(wrong.status, 401);
  assert.equal(missing.status, 401);
  assert.deepEqual(await wrong.json(), await missing.json());
  await call("email-register", { email: "learner@example.org" });
  assert.equal((await call("email-complete", { token: emails[1].token, password: "another sufficiently long password" })).status, 409);
  assert.equal((await call("email-login", { email: "learner@example.org", password })).status, 200);
});

test("password reset is single use and invalidates existing sessions", async () => {
  const { call, emails, progress } = fixture();
  const email = "learner@example.org", password = "a sufficiently long password";
  await call("email-register", { email });
  const registered = await (await call("email-complete", { token: emails[0].token, password })).json();
  assert.equal((await progress(registered.token)).status, 200);
  assert.equal((await call("email-reset-request", { email })).status, 202);
  const resetToken = emails[1].token;
  assert.equal((await call("email-reset-request", { email })).status, 202);
  const olderToken = emails[2].token;
  assert.equal((await call("email-complete", { token: resetToken, password })).status, 400);
  assert.equal((await call("email-reset", { token: resetToken, password: "another sufficiently long password" })).status, 200);
  assert.equal((await progress(registered.token)).status, 401);
  assert.equal((await call("email-reset", { token: olderToken, password: "another sufficiently long password" })).status, 400);
  assert.equal((await call("email-reset", { token: resetToken, password: "another sufficiently long password" })).status, 400);
  assert.equal((await call("email-login", { email, password })).status, 401);
  assert.equal((await call("email-login", { email, password: "another sufficiently long password" })).status, 200);
});

test("links expire, recovery responses are generic, and attempts are limited", async () => {
  const { call, emails, advance, limit } = fixture();
  const first = await call("email-reset-request", { email: "missing@example.org" });
  assert.equal(first.status, 202);
  assert.equal((await first.json()).message, "If the address is eligible, check your email for the next step.");
  advance(21 * 60 * 1000);
  assert.equal((await call("email-reset", { token: emails[0].token, password: "a sufficiently long password" })).status, 400);
  limit();
  assert.equal((await call("email-login", { email: "missing@example.org", password: "anything" })).status, 429);
});

test("email addresses are normalized and malformed addresses rejected", () => {
  assert.equal(normalizeEmail(" Person+notes@Example.org "), "person+notes@example.org");
  for (const value of ["", "x@localhost", "a..b@example.org", ".a@example.org", "a@foo..org", "a@-foo.org", "a@foo-.org"]) assert.equal(normalizeEmail(value), null);
});
