import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db, userSchedules } from "@workspace/db";
import { courses } from "@workspace/db/schema";
import { or } from "drizzle-orm";

const router: IRouter = Router();

/**
 * POST /schedules
 * Saves or updates a full term schedule for the authenticated user.
 */
router.post("/planner/schedules", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { term, courses } = req.body;
  if (!term || !courses) {
    res.status(400).json({ error: "Missing term or courses data" });
    return;
  }

  try {
    await db
      .insert(userSchedules)
      .values({
        userId,
        term,
        data: courses,
      })
      .onConflictDoUpdate({
        target: [userSchedules.userId, userSchedules.term],
        set: {
          data: courses,
          updatedAt: new Date(),
        },
      });

    res.json({ success: true, term });
  } catch (error) {
    logger.error({ error }, "Failed to save schedule");
    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
