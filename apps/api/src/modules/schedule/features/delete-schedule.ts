import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db, userSchedules } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

/**
 * DELETE /schedules/:term
 * Removes a saved schedule record from the database.
 */
router.delete("/planner/schedules/:term", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  try {
    await db
      .delete(userSchedules)
      .where(and(eq(userSchedules.userId, userId), eq(userSchedules.term, term)));

    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to delete schedule");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
