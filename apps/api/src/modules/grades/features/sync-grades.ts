import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { listSavedSchedules } from "../../schedule/public";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

// 2. Sync courses from user_schedules
router.post("/planner/grades/sync", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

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
});

export default router;
