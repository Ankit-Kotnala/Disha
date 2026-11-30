import { createHash, randomBytes } from "node:crypto";
import { hashPassword, validNewPassword, verifyPassword } from "./passwords.mjs";

const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const tokenDigest = (token) => createHash("sha256").update(token).digest("hex");

export function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+$/i.test(email)) return null;
  const [local, domain] = email.split("@");
  const labels = domain.split(".");
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")
    || labels.length < 2 || !/^[a-z]{2,63}$/i.test(labels.at(-1))
    || labels.some((label) => label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label))) return null;
  return email;
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, picture: user.picture };
}

// Email tokens are random, short-lived, stored only as digests, and consumed
// atomically. A new account chooses its password after proving mailbox access.
export function createEmailAuth({ store, issueSession, sendEmail, now = () => Date.now() }) {
  return async function emailAuth(action, body, request) {
    if (["email-register", "email-reset-request", "email-login"].includes(action)) {
      const email = normalizeEmail(body.email);
      if (!email) return { status: 400, body: { error: "Enter a valid email address." } };
      if (!await store.allowAuthAttempt(request, email, action, now())) return { status: 429, body: { error: "Too many attempts. Try again later." } };

      if (action === "email-login") {
        if (typeof body.password !== "string" || Buffer.byteLength(body.password, "utf8") > 1024) {
          return { status: 400, body: { error: "Enter your email and password." } };
        }
        const user = await store.findEmailUser(email);
        if (!await verifyPassword(body.password, user?.passwordHash)) {
          return { status: 401, body: { error: "Email or password is incorrect." } };
        }
        return { status: 200, body: { token: await issueSession(user), user: publicUser(user) } };
      }

      const purpose = action === "email-register" ? "register" : "reset";
      const token = randomBytes(32).toString("base64url");
      const expiresAt = new Date(now() + (purpose === "register" ? 60 : 20) * 60 * 1000);
      const version = purpose === "reset" ? (await store.findEmailUser(email))?.sessionVersion ?? -1 : undefined;
      await store.saveEmailToken({ id: tokenDigest(token), email, purpose, expiresAt, ...(version === undefined ? {} : { version }) });
      await sendEmail({ email, purpose, token });
      return { status: 202, body: { message: "If the address is eligible, check your email for the next step." } };
    }

    if (["email-complete", "email-reset"].includes(action)) {
      if (typeof body.token !== "string" || !tokenPattern.test(body.token) || !validNewPassword(body.password)) {
        return { status: 400, body: { error: "The link or password is invalid." } };
      }
      const purpose = action === "email-complete" ? "register" : "reset";
      const id = tokenDigest(body.token);
      if (!await store.allowTokenAttempt(request, action, now())) return { status: 429, body: { error: "Too many attempts. Try again later." } };
      const pending = await store.findEmailToken(id, purpose, new Date(now()));
      if (!pending) return { status: 400, body: { error: "This link has expired or has already been used." } };
      if (!await store.allowAuthAttempt(request, pending.email, action, now())) return { status: 429, body: { error: "Too many attempts. Try again later." } };
      const passwordHash = await hashPassword(body.password);
      const token = await store.consumeEmailToken(id, purpose, new Date(now()));
      if (!token) return { status: 400, body: { error: "This link has expired or has already been used." } };

      if (purpose === "reset") {
        const updated = await store.resetEmailPassword(token.email, passwordHash, token.version);
        return updated
          ? { status: 200, body: { message: "Password updated. Sign in with your new password." } }
          : { status: 400, body: { error: "This link cannot be used. Request a new one." } };
      }
      const user = await store.createEmailUser(token.email, passwordHash);
      if (!user) return { status: 409, body: { error: "This link cannot be used. Try signing in instead." } };
      return { status: 200, body: { token: await issueSession(user), user: publicUser(user) } };
    }
    return { status: 400, body: { error: "Unsupported sign-in action." } };
  };
}
