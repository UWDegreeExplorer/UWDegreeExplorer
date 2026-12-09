import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { listScheduledCourses } from "../../schedule/public";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

// 2. Sync courses from user_schedules
router.post("/planner/grades/sync", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const courses = await listScheduledCourses(userId);
  if (courses.length > 0) {
    await db
      .insert(userCourseGrades)
      .values(courses.map((c) => ({ userId, term: c.term, courseCode: c.courseCode })))
      .onConflictDoNothing();
  }

  return res.json({ success: true });
});

export default router;
