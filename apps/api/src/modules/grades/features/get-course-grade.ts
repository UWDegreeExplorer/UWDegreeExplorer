import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 3. Get detailed breakdown for a course
router.get("/planner/grades/:term/:courseCode", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;
  const courseCode = req.params.courseCode as string;

  try {
    const [courseGrade] = await db
      .select()
      .from(userCourseGrades)
      .where(
        and(
          eq(userCourseGrades.userId, userId),
          eq(userCourseGrades.term, term),
          eq(userCourseGrades.courseCode, courseCode)
        )
      )
      .limit(1);

    if (!courseGrade) {
      return res.status(404).json({ error: "Course not found in grades" });
    }

    const components = await db
      .select()
      .from(userGradeComponents)
      .where(eq(userGradeComponents.courseGradeId, courseGrade.id))
      .orderBy(userGradeComponents.id);

    return res.json({ ...courseGrade, components });
  } catch (error) {
    logger.error({ error }, "Failed to fetch course grade details");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
