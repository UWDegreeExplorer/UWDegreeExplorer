import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 6. Delete a course grade entry
router.delete("/planner/grades/course/:id", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const id = req.params.id as string;

  try {
    const [courseGrade] = await db
      .select({ id: userCourseGrades.id })
      .from(userCourseGrades)
      .where(and(eq(userCourseGrades.id, Number(id)), eq(userCourseGrades.userId, userId)))
      .limit(1);

    if (!courseGrade) return res.status(403).json({ error: "Forbidden" });

    await db.delete(userCourseGrades).where(eq(userCourseGrades.id, Number(id)));
    return res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to delete course grade");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
