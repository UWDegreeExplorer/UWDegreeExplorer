import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { db, userSchedules } from "@workspace/db";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

const SaveScheduleBody = z.object({
  term: z.string().trim().min(1),
  courses: z.array(z.unknown()),
});

/**
 * POST /schedules
 * Saves or updates a full term schedule for the authenticated user.
 */
router.post("/planner/schedules", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const parsed = SaveScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Missing term or courses data" });
    return;
  }
  const { term, courses } = parsed.data;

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
    res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
