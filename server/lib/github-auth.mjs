import { timingSafeEqual } from "node:crypto";

const STATE_COOKIE = "__Host-openlearning-github-state";
const STATE_PATTERN = /^[A-Za-z0-9_-]{40,64}$/;
const USER_AGENT = "OpenLearning account service";

function validUrl(value, allowedProtocols) {
  try {
    const url = new URL(value);
    if (!allowedProtocols.includes(url.protocol) || url.username || url.password) return null;
    return url;
  } catch { return null; }
}

function cookieValue(request, name) {
  const cookies = request.headers.get("cookie") ?? "";
  for (const item of cookies.split(";")) {
    const index = item.indexOf("=");
    if (index < 0 || item.slice(0, index).trim() !== name) continue;
    return item.slice(index + 1).trim();
  }
  return "";
}

function sameState(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function cookie(state, maxAge) {
  return `${STATE_COOKIE}=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function redirectResponse(url, setCookie) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: url.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      ...(setCookie ? { "Set-Cookie": setCookie } : {}),
    },
  });
}

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function createGitHubAuth({ clientId, clientSecret, callbackUrl, siteUrl, allowedOrigins, store, issueSession }) {
  const client = String(clientId ?? "").trim();
  const secret = String(clientSecret ?? "").trim();
  const callback = validUrl(String(callbackUrl ?? "").trim(), ["https:"]);
  const site = validUrl(String(siteUrl ?? "").trim(), ["https:", "http:"]);
  const siteAllowed = site && (site.protocol === "https:" || ["localhost", "127.0.0.1"].includes(site.hostname)) && allowedOrigins.includes(site.origin);
  const enabled = Boolean(client && secret && callback && siteAllowed && store && issueSession);

  function returnToSite(values) {
    const target = new URL(site.href);
    target.hash = new URLSearchParams(values).toString();
    return target;
  }

  async function start(request) {
    if (!enabled) return jsonError("GitHub sign-in is not configured.", 503);
    const state = new URL(request.url).searchParams.get("state") ?? "";
    if (!STATE_PATTERN.test(state)) return jsonError("A valid sign-in state is required.", 400);
    const authorize = new URL("https://github.com/login/oauth/authorize");
    authorize.searchParams.set("client_id", client);
    authorize.searchParams.set("redirect_uri", callback.href);
    authorize.searchParams.set("scope", "read:user user:email");
    authorize.searchParams.set("state", state);
    return redirectResponse(authorize, cookie(state, 600));
  }

  async function finish(request) {
    if (!enabled) return jsonError("GitHub sign-in is not configured.", 503);
    const params = new URL(request.url).searchParams;
    const state = params.get("state") ?? "";
    const clearState = cookie("", 0);
    const fail = () => redirectResponse(returnToSite({ github_error: "1", ...(state ? { github_state: state } : {}) }), clearState);
    const code = params.get("code") ?? "";
    const storedState = cookieValue(request, STATE_COOKIE);
    if (!STATE_PATTERN.test(state) || !storedState || !sameState(state, storedState) || !code || code.length > 512 || params.has("error")) return fail();

    try {
      // Share one deadline across GitHub's token and profile calls so the
      // serverless callback stays inside its configured execution window.
      const githubDeadline = AbortSignal.timeout(12000);
      const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": USER_AGENT },
        body: JSON.stringify({ client_id: client, client_secret: secret, code, redirect_uri: callback.href, state }),
        signal: githubDeadline,
      });
      if (!tokenResponse.ok) return fail();
      const tokenResult = await tokenResponse.json();
      if (typeof tokenResult?.access_token !== "string" || tokenResult.error) return fail();
      const githubHeaders = { Accept: "application/vnd.github+json", Authorization: `Bearer ${tokenResult.access_token}`, "User-Agent": USER_AGENT, "X-GitHub-Api-Version": "2022-11-28" };
      const userResponse = await fetch("https://api.github.com/user", { headers: githubHeaders, signal: githubDeadline });
      if (!userResponse.ok) return fail();
      const profile = await userResponse.json();
      if (!Number.isSafeInteger(profile?.id) || profile.id <= 0) return fail();

      let email = typeof profile.email === "string" ? profile.email : "";
      try {
        const emailsResponse = await fetch("https://api.github.com/user/emails", { headers: githubHeaders, signal: githubDeadline });
        if (emailsResponse.ok) {
          const emails = await emailsResponse.json();
          const verifiedPrimary = Array.isArray(emails) && emails.find((item) => item?.primary === true && item?.verified === true && typeof item.email === "string");
          if (verifiedPrimary) email = verifiedPrimary.email;
        }
      } catch { /* A verified public profile can still sign in if email lookup is unavailable. */ }

      const text = (value, fallback, max) => typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
      const identity = {
        sub: `github:${profile.id}`,
        name: text(profile.name, text(profile.login, "GitHub learner", 120), 120),
        email: text(email, "", 254),
        picture: typeof profile.avatar_url === "string" && profile.avatar_url.startsWith("https://") ? profile.avatar_url.slice(0, 2048) : "",
      };
      const user = await store.saveUser(identity);
      const token = await issueSession(user);
      const destination = returnToSite({
        github_state: state,
        github_token: token,
        github_id: user.id,
        github_name: user.name,
        github_email: user.email,
        github_picture: user.picture,
      });
      return redirectResponse(destination, clearState);
    } catch {
      return fail();
    }
  }

  return { enabled, start, finish };
}
