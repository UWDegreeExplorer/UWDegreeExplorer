import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { listSavedSchedules } from "../../schedule/public";
import { eq, sql, inArray } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";
import { calculateCourseGradeSummary } from "../domain/grade-calculator";

const router: IRouter = Router();

// 1. Get all grade summaries for the user
router.get("/planner/grades", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

  try {
    const grades = await db
      .select()
      .from(userCourseGrades)
      .where(eq(userCourseGrades.userId, userId))
      .orderBy(sql`${userCourseGrades.term} DESC`, userCourseGrades.courseCode);

    // Fetch all components for these courses to calculate summaries
    const allComponents = grades.length > 0
      ? await db
          .select()
          .from(userGradeComponents)
          .where(inArray(userGradeComponents.courseGradeId, grades.map(g => g.id)))
      : [];

    // Get all current schedule course codes for reference
    const schedules = await listSavedSchedules(userId);
    
    const activeCourseMap = new Set();
    schedules.forEach(s => {
      const courses = (s.data as any[]) || [];
      courses.forEach(c => {
        if (c.courseCode) activeCourseMap.add(`${s.term}-${c.courseCode}`);
      });
    });

    const gradesWithStats = grades.map(g => {
      const stats = calculateCourseGradeSummary(allComponents, g.id);
      return {
        ...g,
        ...stats,
        isActive: activeCourseMap.has(`${g.term}-${g.courseCode}`)
      };
    });

    return res.json(gradesWithStats);
  } catch (error) {
    logger.error({ error }, "Failed to fetch grades");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
