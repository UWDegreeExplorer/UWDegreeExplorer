import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db, userSchedules } from "@workspace/db";
import { eq, and, not } from "drizzle-orm";

const router: IRouter = Router();

/**
 * GET /schedules/:term
 * Returns the full JSON payload of a saved schedule for a specific term.
 */
router.get("/planner/schedules/:term", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { term } = req.params;

  try {
    const [schedule] = await db
      .select()
      .from(userSchedules)
      .where(and(eq(userSchedules.userId, userId), eq(userSchedules.term, term)))
      .limit(1);

    if (!schedule) {
      res.status(404).json({ error: "Schedule not found" });
      return;
    }

    res.json(schedule);
  } catch (error) {
    logger.error({ error }, "Failed to fetch schedule detail");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
