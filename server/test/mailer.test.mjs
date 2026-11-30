import test from "node:test";
import assert from "node:assert/strict";
import { createGmailSender, gmailSettings } from "../lib/mailer.mjs";

const config = { user: "mailer@example.org", password: "abcdefghijklmnop", siteUrl: "https://example.org/OpenLearning/", allowedOrigins: ["https://example.org"] };

test("Gmail settings require a private app password and an allowed secure site URL", () => {
  assert.ok(gmailSettings(config));
  assert.equal(gmailSettings({ ...config, password: "short" }), null);
  assert.equal(gmailSettings({ ...config, siteUrl: "https://other.org/OpenLearning/" }), null);
  assert.equal(gmailSettings({ ...config, siteUrl: "http://example.org/" }), null);
  assert.equal(gmailSettings({ ...config, siteUrl: "https://example.org/#other" }), null);
});

test("verification links use fragments and the SMTP connection closes", async () => {
  let options, email, closed = false;
  const sender = createGmailSender(gmailSettings(config), (value) => {
    options = value;
    return { async sendMail(message) { email = message; }, close() { closed = true; } };
  });
  await sender({ email: "learner@example.org", purpose: "register", token: "a".repeat(43) });
  assert.equal(options.host, "smtp.gmail.com");
  assert.equal(options.secure, true);
  assert.equal(email.to, "learner@example.org");
  assert.match(email.text, /https:\/\/example\.org\/OpenLearning\/#email-register=/);
  assert.equal(closed, true);
});

test("SMTP errors close the connection and do not pretend delivery succeeded", async () => {
  let closed = false;
  const sender = createGmailSender(gmailSettings(config), () => ({
    async sendMail() { throw new Error("test delivery failure"); }, close() { closed = true; },
  }));
  await assert.rejects(sender({ email: "learner@example.org", purpose: "reset", token: "a".repeat(43) }));
  assert.equal(closed, true);
});
