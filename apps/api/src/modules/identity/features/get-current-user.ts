import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/auth/me", async (req, res) => {
  if (!req.session.userId) {
    res.json({ user: null });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.session.userId)).limit(1);
  if (!user || user.status === "blocked") {
    if (user?.status === "blocked") req.session.destroy(() => {});
    res.json({ user: null });
    return;
  }
  res.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      email: user.email,
      isAdmin: user.isAdmin,
      isStudentVerified: user.isStudentVerified,
      studentEmail: user.studentEmail,
      createdAt: user.createdAt,
      avatarUrl: user.avatarUrl ?? null,
      status: user.status,
    },
  });
});

export default router;
