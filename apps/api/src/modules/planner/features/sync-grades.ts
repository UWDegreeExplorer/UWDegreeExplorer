import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userSchedules } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

// 2. Sync courses from user_schedules
router.post("/planner/grades/sync", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    // Get all schedules
    const schedules = await db
      .select()
      .from(userSchedules)
      .where(eq(userSchedules.userId, userId));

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
