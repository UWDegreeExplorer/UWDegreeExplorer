import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.delete("/auth/me", requireAuth, async (req, res) => {
  await db.delete(usersTable).where(eq(usersTable.id, currentUserId(req)));
  req.session.destroy(() => res.json({ message: "Deleted" }));
});

export default router;
