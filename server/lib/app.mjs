import { cleanProgress, validateProgress } from "./validation.mjs";

const MAX_BODY_BYTES = 256 * 1024;
const CONTENT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function cleanNotificationSettings(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const lists = [value?.followedCourses, value?.readUpdateIds];
  if (lists.some((items) => items !== undefined && (!Array.isArray(items) || items.length > 1000 || items.some((item) => typeof item !== "string" || item.length > 120 || !CONTENT_ID.test(item))))) return null;
  return {
    followedCourses: [...new Set(value.followedCourses ?? [])],
    readUpdateIds: [...new Set(value.readUpdateIds ?? [])].slice(-1000),
  };
}

function response(body, status, headers) {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}

async function readJson(request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BODY_BYTES) return null;
  try {
    if (!request.body) return null;
    const reader = request.body.getReader();
    const parts = [];
    let size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    const buffer = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) { buffer.set(part, offset); offset += part.byteLength; }
    return JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    return null;
  }
}

export function createApp({ allowedOrigins, verifyGoogle, issueSession, verifySession, store, emailAuth, githubAuth, googleEnabled = true }) {
  return async function handle(request) {
    const requestUrl = new URL(request.url);
    const path = requestUrl.pathname.replace(/\/+$/, "");
    const origin = request.headers.get("origin");
    const githubCallback = path === "/api/auth/github/callback" && request.method === "GET";
    // OAuth callbacks are cross-site top-level navigations. Their state cookie
    // and client-held nonce validate the flow instead of the CORS origin.
    if (origin && !allowedOrigins.includes(origin) && !githubCallback) return response({ error: "Origin not allowed." }, 403, { Vary: "Origin" });
    const cors = {
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
      "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return response(null, 204, cors);

    try {
      if (path === "/api/auth/github/start" && request.method === "GET") {
        if (!githubAuth?.enabled) return response({ error: "GitHub sign-in is not configured." }, 503, cors);
        return githubAuth.start(request);
      }
      if (path === "/api/auth/github/callback" && request.method === "GET") {
        if (!githubAuth?.enabled) return response({ error: "GitHub sign-in is not configured." }, 503, cors);
        return githubAuth.finish(request);
      }
      if (path === "/api/auth" && request.method === "GET") {
        return response({ google: googleEnabled, email: Boolean(emailAuth), github: Boolean(githubAuth?.enabled) }, 200, cors);
      }
      if (path === "/api/auth" && request.method === "POST") {
        const body = await readJson(request);
        if (typeof body?.action === "string" && body.action.startsWith("email-")) {
          if (!emailAuth) return response({ error: "Email sign-in is not configured." }, 503, cors);
          const result = await emailAuth(body.action, body, request);
          return response(result.body, result.status, cors);
        }
        if (!googleEnabled) return response({ error: "Google sign-in is not configured." }, 503, cors);
        if (!body || typeof body.credential !== "string" || body.credential.length > 8192) {
          return response({ error: "A Google credential is required." }, 400, cors);
        }
        const identity = await verifyGoogle(body.credential);
        if (!identity) return response({ error: "Google sign-in could not be verified." }, 401, cors);
        const user = await store.saveUser(identity);
        const token = await issueSession(user);
        return response({ token, user }, 200, cors);
      }

      if (path === "/api/notifications" && ["GET", "PUT"].includes(request.method)) {
        const header = request.headers.get("authorization") ?? "";
        const session = header.startsWith("Bearer ") ? await verifySession(header.slice(7)) : null;
        if (!session || (store.sessionValid && !await store.sessionValid(session))) return response({ error: "Sign in to sync course updates." }, 401, cors);
        if (request.method === "GET") return response(await store.getNotificationSettings(session.id), 200, cors);
        const body = await readJson(request);
        const settings = cleanNotificationSettings(body);
        if (!settings) return response({ error: "The course update settings are invalid." }, 400, cors);
        return response(await store.saveNotificationSettings(session.id, settings), 200, cors);
      }

      if (path === "/api/progress" && ["GET", "PUT"].includes(request.method)) {
        const header = request.headers.get("authorization") ?? "";
        const session = header.startsWith("Bearer ") ? await verifySession(header.slice(7)) : null;
        if (!session || (store.sessionValid && !await store.sessionValid(session))) return response({ error: "Sign in to access your progress." }, 401, cors);
        if (request.method === "GET") {
          return response(await store.getProgress(session.id), 200, cors);
        }
        const body = await readJson(request);
        if (!body || !Number.isSafeInteger(body.version) || body.version < 0 || !validateProgress(body.progress)) {
          return response({ error: "The progress data is invalid." }, 400, cors);
        }
        const saved = await store.saveProgress(session.id, body.version, cleanProgress(body.progress));
        if (!saved) return response({ error: "Progress changed on another device.", conflict: true }, 409, cors);
        return response(saved, 200, cors);
      }
      return response({ error: "Not found." }, 404, cors);
    } catch (error) {
      // Do not log connection strings, tokens, or other request data.
      console.error("OpenLearning API error:", error?.name ?? "Error");
      return response({ error: "The account service is temporarily unavailable." }, 503, cors);
    }
  };
}
