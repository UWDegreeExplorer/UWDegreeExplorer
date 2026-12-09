import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.delete("/auth/me", async (req, res) => {
  if (!req.session.userId) res.status(401).json({ message: "Unauthorized" });
  if (!req.session.userId) return;
  await db.delete(usersTable).where(eq(usersTable.id, req.session.userId));
  req.session.destroy(() => res.json({ message: "Deleted" }));
});

export default router;
