import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { listSavedSchedules } from "../../schedule/public";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 2. Sync courses from user_schedules
router.post("/planner/grades/sync", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

  try {
    // Get all schedules
    const schedules = await listSavedSchedules(userId);

    for (const schedule of schedules) {
      const courses = (schedule.data as any[]) || [];
      for (const course of courses) {
        const courseCode = course.courseCode;
        if (!courseCode) continue;

        // Upsert course grade entry
        await db
          .insert(userCourseGrades)
          .values({
            userId,
            term: schedule.term,
            courseCode,
          })
          .onConflictDoNothing();
      }
    }

    return res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to sync grades");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
