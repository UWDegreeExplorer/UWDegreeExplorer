import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { toPublicUser } from "../domain/public-user";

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
    user: toPublicUser(user),
  });
});

export default router;
