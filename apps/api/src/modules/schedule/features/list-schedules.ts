import { Router, type IRouter } from "express";
import { db, userSchedules } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

// --- USER DATA PERSISTENCE ROUTES ---

/**
 * GET /schedules
 * Returns a list of saved schedule metadata for the authenticated user.
 */
router.get("/planner/schedules", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const schedules = await db
    .select({ term: userSchedules.term, updatedAt: userSchedules.updatedAt })
    .from(userSchedules)
    .where(eq(userSchedules.userId, userId))
    .orderBy(sql`${userSchedules.term} DESC`);

  res.json(schedules);
});

export default router;
