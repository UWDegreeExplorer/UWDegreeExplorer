import { generateKeyPairSync, createSign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { OAuth2Client } from "google-auth-library";
import { InvalidGoogleCredential, verifyGoogleIdToken } from "./google-id-token";

const CLIENT_ID = "our-app.apps.googleusercontent.com";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

/** A client that trusts our test key instead of fetching Google's. */
class TestClient extends OAuth2Client {
  override async getFederatedSignonCertsAsync() {
    return { certs: { test: publicKey.export({ type: "spki", format: "pem" }).toString() } } as any;
  }
}

const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
function sign(claims: Record<string, unknown>) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "RS256", kid: "test", typ: "JWT" })}.${b64({
    iss: "https://accounts.google.com",
    aud: CLIENT_ID,
    iat: now,
    exp: now + 600,
    email: "Student@uwaterloo.ca",
    email_verified: true,
    name: "Student",
    ...claims,
  })}`;
  const signature = createSign("RSA-SHA256").update(body).sign(privateKey).toString("base64url");
  return `${body}.${signature}`;
}

const verify = (token: string) => verifyGoogleIdToken(token, CLIENT_ID, new TestClient());

describe("verifyGoogleIdToken", () => {
  it("returns the profile of a token issued to this app", async () => {
    await expect(verify(sign({}))).resolves.toEqual({
      email: "student@uwaterloo.ca",
      name: "Student",
      picture: null,
    });
  });

  it("refuses a token issued to another app", async () => {
    await expect(verify(sign({ aud: "someone-else.apps.googleusercontent.com" }))).rejects.toThrow(
      InvalidGoogleCredential,
    );
  });

  it("refuses an expired token", async () => {
    const past = Math.floor(Date.now() / 1000) - 7200;
    await expect(verify(sign({ iat: past, exp: past + 600 }))).rejects.toThrow(InvalidGoogleCredential);
  });

  it("refuses a tampered token", async () => {
    const [h, , s] = sign({}).split(".");
    await expect(verify(`${h}.${b64({ aud: CLIENT_ID, email: "admin@x.com" })}.${s}`)).rejects.toThrow(
      InvalidGoogleCredential,
    );
  });

  it("refuses an unverified email", async () => {
    await expect(verify(sign({ email_verified: false }))).rejects.toThrow("Email not verified");
  });
});
