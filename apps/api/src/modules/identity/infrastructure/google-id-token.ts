import { OAuth2Client } from "google-auth-library";
import { normalizeEmail } from "../domain/student-email";

/** What we take from a verified Google ID token. */
export interface GoogleProfile {
  email: string;
  name: string | null;
  picture: string | null;
}

export class InvalidGoogleCredential extends Error {}

const defaultClient = new OAuth2Client();

/**
 * Checks a Google ID token's signature, expiry, issuer and audience: it must
 * have been issued to this app's client id, so a token another site obtained
 * for the same Google account is refused. Only verified emails are accepted.
 */
export async function verifyGoogleIdToken(
  idToken: string,
  clientId: string,
  client: OAuth2Client = defaultClient,
): Promise<GoogleProfile> {
  let payload;
  try {
    payload = (await client.verifyIdToken({ idToken, audience: clientId })).getPayload();
  } catch {
    throw new InvalidGoogleCredential("Google sign-in could not be verified");
  }
  if (!payload?.email) throw new InvalidGoogleCredential("Google account has no email");
  if (payload.email_verified !== true) throw new InvalidGoogleCredential("Email not verified");
  return { email: normalizeEmail(payload.email), name: payload.name ?? null, picture: payload.picture ?? null };
}
