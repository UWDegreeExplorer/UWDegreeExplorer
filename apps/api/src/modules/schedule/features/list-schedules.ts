import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db, userSchedules } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// --- USER DATA PERSISTENCE ROUTES ---

/**
 * GET /schedules
 * Returns a list of saved schedule metadata for the authenticated user.
 */
router.get("/planner/schedules", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

  try {
    const schedules = await db
      .select({ term: userSchedules.term, updatedAt: userSchedules.updatedAt })
      .from(userSchedules)
      .where(eq(userSchedules.userId, userId))
      .orderBy(sql`${userSchedules.term} DESC`);

    res.json(schedules);
  } catch (error) {
    logger.error({ error }, "Failed to fetch saved schedules");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
