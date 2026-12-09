import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { GoogleLoginBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/auth/google", async (req, res) => {
  const parsed = GoogleLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid Google data" });
    return;
  }
    const { accessToken, password } = parsed.data;

    try {
      const userRes = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`);
      const googleUser = await userRes.json() as any;
      const { name, picture, email, email_verified } = googleUser;

      if (!email_verified) {
        res.status(401).json({ message: "Email not verified" });
        return;
      }

      let [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);

      if (!user) {
        // High Security (P1): Enforce 2-step flow using server-side session state
        if (!password) {
          // Step 1: Identity verified via Google, set the lock in session
          (req.session as any).pendingGoogleEmail = email;
          res.status(200).json({ 
            needsPassword: true, 
            email, 
            suggestedName: name 
          });
          return;
        }

        // Step 2: Password submission - verify the session lock exists and matches
        if ((req.session as any).pendingGoogleEmail !== email) {
          res.status(403).json({ message: "Registration session expired or invalid. Please try Google login again." });
          return;
        }

        // High Security: Enforce minimum password length in backend (6 chars)
        if (password.length < 6) {
          res.status(400).json({ message: "Password must be at least 6 characters" });
          return;
        }

        // Create new user with the user-provided password
        const baseUsername = email.split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
        const passwordHash = await bcrypt.hash(password, 10);
        [user] = await db.insert(usersTable).values({
          username: `${baseUsername}${Math.random().toString(36).slice(-4)}`,
          displayName: name || baseUsername,
          email,
          passwordHash,
          avatarUrl: picture || null,
        }).returning();

        // High Security: Clear the session lock after successful creation
        delete (req.session as any).pendingGoogleEmail;
      }

    if (!user) {
      res.status(500).json({ message: "Auth failed" });
      return;
    }

    if (user.status === "blocked") {
      res.status(403).json({ message: "Your account has been blocked. Reason: " + (user.blockedReason || "No reason provided") });
      return;
    }

    req.session.userId = user.id;
    res.json({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      isAdmin: user.isAdmin,
      isStudentVerified: user.isStudentVerified,
      studentEmail: user.studentEmail,
      createdAt: user.createdAt,
      avatarUrl: picture || user.avatarUrl || null,
      status: user.status,
    });
  } catch (error) {
    res.status(401).json({ message: "Google auth failed" });
  }
});

export default router;
