import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GoogleLoginBody } from "@workspace/api-zod";
import { establishSession } from "../../../shared/http/session";
import { parseBody } from "../../../shared/http/request";
import { HttpError, badRequest, forbidden } from "../../../shared/http/errors";
import { toPublicUser } from "../domain/public-user";
import { InvalidGoogleCredential, verifyGoogleIdToken, type GoogleProfile } from "../infrastructure/google-id-token";

declare module "express-session" {
  interface SessionData {
    /** A verified Google profile waiting for the user to choose a password. */
    pendingGoogleSignup?: GoogleProfile;
  }
}

const router: IRouter = Router();

async function verifiedProfile(credential: string): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new HttpError(503, "Google sign-in is not configured");
  try {
    return await verifyGoogleIdToken(credential, clientId);
  } catch (error) {
    if (error instanceof InvalidGoogleCredential) throw new HttpError(401, error.message);
    throw error;
  }
}

/**
 * Step 1 sends the Google ID token: an existing account signs in, a new one
 * gets `needsPassword` and the verified profile is kept in the session.
 * Step 2 sends only the password, and the account is created from that
 * profile.
 */
router.post("/auth/google", async (req, res) => {
  const { credential, password } = parseBody(GoogleLoginBody, req, "Invalid Google data");

  let profile: GoogleProfile;
  if (credential) {
    profile = await verifiedProfile(credential);
  } else {
    if (!password) throw badRequest("Google credential is required");
    const pending = req.session.pendingGoogleSignup;
    if (!pending) throw forbidden("Registration session expired or invalid. Please try Google login again.");
    profile = pending;
  }

  let [user] = await db.select().from(usersTable).where(eq(usersTable.email, profile.email)).limit(1);

  if (!user) {
    if (!password) {
      req.session.pendingGoogleSignup = profile;
      res.json({ needsPassword: true, email: profile.email, suggestedName: profile.name });
      return;
    }
    const baseUsername = profile.email.split("@")[0].replace(/[^a-z0-9]/g, "");
    [user] = await db
      .insert(usersTable)
      .values({
        username: `${baseUsername}${Math.random().toString(36).slice(-4)}`,
        displayName: profile.name || baseUsername,
        email: profile.email,
        passwordHash: await bcrypt.hash(password, 10),
        avatarUrl: profile.picture,
      })
      .returning();
  }

  if (user.status === "blocked") {
    throw forbidden("Your account has been blocked. Reason: " + (user.blockedReason || "No reason provided"));
  }

  // Regenerating the session also drops pendingGoogleSignup.
  await establishSession(req, user.id);
  res.json(toPublicUser(user, { avatarUrl: profile.picture || user.avatarUrl || null }));
});

export default router;
