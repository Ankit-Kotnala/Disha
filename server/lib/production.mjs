import { MongoClient } from "mongodb";
import { OAuth2Client } from "google-auth-library";
import { createHash, createHmac } from "node:crypto";
import { createApp } from "./app.mjs";
import { createEmailAuth } from "./email-auth.mjs";
import { createGitHubAuth } from "./github-auth.mjs";
import { createGmailSender, gmailSettings } from "./mailer.mjs";
import { issueSession, verifySession } from "./sessions.mjs";

let connection;
let authIndexes;
const google = new OAuth2Client();

async function database() {
  if (!process.env.MONGODB_URI) throw new Error("Missing database configuration");
  if (!connection) {
    const client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 10000 });
    connection = client.connect().then(() => client.db("openlearning")).catch(async (error) => {
      connection = undefined;
      await client.close().catch(() => {});
      throw error;
    });
  }
  return connection;
}

async function authDatabase() {
  const db = await database();
  if (!authIndexes) {
    authIndexes = Promise.all([
      db.collection("email_tokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      db.collection("auth_rate_limits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]).catch((error) => { authIndexes = undefined; throw error; });
  }
  await authIndexes;
  return db;
}

function secret() {
  const value = process.env.SESSION_SECRET ?? "";
  if (new TextEncoder().encode(value).byteLength < 32) throw new Error("Missing session configuration");
  return new TextEncoder().encode(value);
}

const emailId = (email) => "email:" + createHash("sha256").update(email).digest("hex");
const limitedKey = (value) => createHmac("sha256", secret()).update(value).digest("hex");

const store = {
  async saveUser(identity) {
    const db = await database();
    const user = { id: identity.sub, name: identity.name ?? "", email: identity.email ?? "", picture: identity.picture ?? "" };
    await db.collection("users").updateOne(
      { _id: user.id },
      { $set: { name: user.name, email: user.email, picture: user.picture, lastSignIn: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    const saved = await db.collection("users").findOne({ _id: user.id }, { projection: { sessionVersion: 1 } });
    return { ...user, sessionVersion: saved?.sessionVersion ?? 0 };
  },
  async getNotificationSettings(id) {
    const db = await database();
    const user = await db.collection("users").findOne({ _id: id }, { projection: { notificationSettings: 1 } });
    const settings = user?.notificationSettings;
    return {
      followedCourses: Array.isArray(settings?.followedCourses) ? settings.followedCourses : [],
      readUpdateIds: Array.isArray(settings?.readUpdateIds) ? settings.readUpdateIds : [],
      initialized: Boolean(settings && typeof settings === "object"),
    };
  },
  async saveNotificationSettings(id, settings) {
    const db = await database();
    await db.collection("users").updateOne(
      { _id: id },
      { $set: { notificationSettings: { ...settings, updatedAt: new Date() } } },
    );
    return { ...settings, initialized: true };
  },
  async sessionValid(session) {
    const db = await database();
    const user = await db.collection("users").findOne({ _id: session.id }, { projection: { sessionVersion: 1 } });
    return Boolean(user && (user.sessionVersion ?? 0) === (session.version ?? 0));
  },
  async allowAuthAttempt(request, email, action, timestamp) {
    const db = await authDatabase();
    // Vercel overwrites this header. Other hosts use a shared fallback unless
    // they provide their own trusted client-IP integration.
    const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : "local";
    const client = ip && ip.length <= 64 ? ip : "unknown";
    const windowMs = 15 * 60 * 1000;
    const bucket = Math.floor(timestamp / windowMs);
    const emailLimit = action === "email-login" ? 10 : 5;
    const ipLimit = action === "email-login" ? 40 : 20;
    const collection = db.collection("auth_rate_limits");
    const keys = [["address:" + email, emailLimit], ["ip:" + client, ipLimit]];
    const checks = keys.map(async ([key, limit]) => {
      const id = limitedKey(`${action}:${key}:${bucket}`);
      const result = await collection.findOneAndUpdate(
        { _id: id },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) } },
        { upsert: true, returnDocument: "after" },
      );
      return Boolean(result && result.count <= limit);
    });
    const counts = await Promise.all(checks);
    if (!counts.every(Boolean)) return false;
    if (action === "email-register" || action === "email-reset-request") {
      // Reserve most of the sender's Gmail quota for normal use and cap abuse
      // across all IP addresses and email addresses on every server instance.
      const dayMs = 24 * 60 * 60 * 1000, day = Math.floor(timestamp / dayMs);
      const result = await collection.findOneAndUpdate(
        { _id: limitedKey(`email-delivery:global:${day}`) },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((day + 2) * dayMs) } },
        { upsert: true, returnDocument: "after" },
      );
      return Boolean(result && result.count <= 100);
    }
    return true;
  },
  async allowTokenAttempt(request, action, timestamp) {
    const db = await authDatabase();
    const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : "local";
    const client = ip && ip.length <= 64 ? ip : "unknown";
    const windowMs = 15 * 60 * 1000;
    const bucket = Math.floor(timestamp / windowMs);
    const result = await db.collection("auth_rate_limits").findOneAndUpdate(
      { _id: limitedKey(`${action}:token-ip:${client}:${bucket}`) },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) } },
      { upsert: true, returnDocument: "after" },
    );
    return Boolean(result && result.count <= 50);
  },
  async saveEmailToken({ id, email, purpose, expiresAt, version }) {
    const db = await authDatabase();
    await db.collection("email_tokens").insertOne({ _id: id, email, purpose, expiresAt, ...(version === undefined ? {} : { version }) });
  },
  async findEmailToken(id, purpose, now) {
    const db = await authDatabase();
    return db.collection("email_tokens").findOne({ _id: id, purpose, expiresAt: { $gt: now } });
  },
  async consumeEmailToken(id, purpose, now) {
    const db = await authDatabase();
    return db.collection("email_tokens").findOneAndDelete({ _id: id, purpose, expiresAt: { $gt: now } });
  },
  async findEmailUser(email) {
    const db = await database();
    const record = await db.collection("users").findOne({ _id: emailId(email) });
    return record ? { id: record._id, name: record.name, email: record.email, picture: "", passwordHash: record.passwordHash, sessionVersion: record.sessionVersion ?? 0 } : null;
  },
  async createEmailUser(email, passwordHash) {
    const db = await database();
    const user = { id: emailId(email), name: "", email, picture: "", sessionVersion: 0 };
    try {
      await db.collection("users").insertOne({ _id: user.id, name: user.name, email, picture: "", passwordHash, sessionVersion: 0, createdAt: new Date(), lastSignIn: new Date() });
      return user;
    } catch (error) {
      if (error?.code === 11000) return null;
      throw error;
    }
  },
  async resetEmailPassword(email, passwordHash, version) {
    const db = await database();
    const updated = await db.collection("users").updateOne(
      { _id: emailId(email), sessionVersion: version },
      { $set: { passwordHash, passwordUpdatedAt: new Date() }, $inc: { sessionVersion: 1 } },
    );
    return updated.matchedCount === 1;
  },
  async getProgress(id) {
    const db = await database();
    const record = await db.collection("progress").findOne({ _id: id });
    return record ? { version: record.version, progress: record.progress } : { version: 0, progress: null };
  },
  async saveProgress(id, version, progress) {
    const db = await database();
    const collection = db.collection("progress");
    if (version === 0) {
      try {
        await collection.insertOne({ _id: id, version: 1, progress, updatedAt: new Date() });
        return { version: 1 };
      } catch (error) {
        if (error?.code === 11000) return null;
        throw error;
      }
    }
    const updated = await collection.updateOne(
      { _id: id, version },
      { $set: { progress, updatedAt: new Date() }, $inc: { version: 1 } },
    );
    return updated.matchedCount ? { version: version + 1 } : null;
  },
};

export async function handle(request) {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean);
  if (!allowedOrigins.length) {
    return new Response(JSON.stringify({ error: "Account service is not configured." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  try { secret(); } catch {
    return new Response(JSON.stringify({ error: "Account service is not configured." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  const settings = gmailSettings({ user: process.env.GMAIL_USER, password: process.env.GMAIL_APP_PASSWORD, siteUrl: process.env.PUBLIC_SITE_URL, allowedOrigins });
  const sessionIssuer = (user) => issueSession(user, secret());
  const githubAuth = createGitHubAuth({
    clientId: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackUrl: process.env.GITHUB_CALLBACK_URL,
    siteUrl: process.env.PUBLIC_SITE_URL,
    allowedOrigins,
    store,
    issueSession: sessionIssuer,
  });
  const app = createApp({
    allowedOrigins,
    store,
    githubAuth,
    googleEnabled: Boolean(process.env.GOOGLE_CLIENT_ID),
    emailAuth: settings ? createEmailAuth({ store, issueSession: sessionIssuer, sendEmail: createGmailSender(settings) }) : undefined,
    async verifyGoogle(credential) {
      try {
        const ticket = await google.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
        const payload = ticket.getPayload();
        return payload?.sub ? payload : null;
      } catch {
        return null;
      }
    },
    issueSession: sessionIssuer,
    verifySession: (token) => verifySession(token, secret()),
  });
  return app(request);
}
