import { SignJWT, jwtVerify } from "jose";

export async function issueSession(user, secret) {
  return new SignJWT({ name: user.name, email: user.email, picture: user.picture, sv: user.sessionVersion ?? 0 })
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
    const version = payload.sv ?? 0; // Sessions issued before versioning remain valid.
    return payload.sub && Number.isSafeInteger(version) && version >= 0 ? { id: payload.sub, version } : null;
  } catch {
    return null;
  }
}
