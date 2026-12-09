import { Router, type IRouter } from "express";
import { db, userSchedules } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

/**
 * DELETE /schedules/:term
 * Removes a saved schedule record from the database.
 */
router.delete("/planner/schedules/:term", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  await db
    .delete(userSchedules)
    .where(and(eq(userSchedules.userId, userId), eq(userSchedules.term, term)));

  res.json({ success: true });
});

export default router;
