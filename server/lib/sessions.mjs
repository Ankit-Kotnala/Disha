import { SignJWT, jwtVerify } from "jose";

export async function issueSession(user, secret) {
  return new SignJWT({ name: user.name, email: user.email, picture: user.picture })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("openlearning")
    .setAudience("openlearning")
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}

export async function verifySession(token, secret) {
  try {
    const { payload } = await jwtVerify(token, secret, { issuer: "openlearning", audience: "openlearning", algorithms: ["HS256"] });
    return payload.sub ? { id: payload.sub } : null;
  } catch {
    return null;
  }
}
