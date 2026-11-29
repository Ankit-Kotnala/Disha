import { MongoClient } from "mongodb";
import { OAuth2Client } from "google-auth-library";
import { createApp } from "./app.mjs";
import { issueSession, verifySession } from "./sessions.mjs";

let connection;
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

function secret() {
  const value = process.env.SESSION_SECRET ?? "";
  if (new TextEncoder().encode(value).byteLength < 32) throw new Error("Missing session configuration");
  return new TextEncoder().encode(value);
}

const store = {
  async saveUser(identity) {
    const db = await database();
    const user = { id: identity.sub, name: identity.name ?? "", email: identity.email ?? "", picture: identity.picture ?? "" };
    await db.collection("users").updateOne(
      { _id: user.id },
      { $set: { name: user.name, email: user.email, picture: user.picture, lastSignIn: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    return user;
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
  if (!allowedOrigins.length || !process.env.GOOGLE_CLIENT_ID) {
    return new Response(JSON.stringify({ error: "Account service is not configured." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  try { secret(); } catch {
    return new Response(JSON.stringify({ error: "Account service is not configured." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  const app = createApp({
    allowedOrigins,
    store,
    async verifyGoogle(credential) {
      try {
        const ticket = await google.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
        const payload = ticket.getPayload();
        return payload?.sub ? payload : null;
      } catch {
        return null;
      }
    },
    issueSession: (user) => issueSession(user, secret()),
    verifySession: (token) => verifySession(token, secret()),
  });
  return app(request);
}
