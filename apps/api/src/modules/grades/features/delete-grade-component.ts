import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 5. Delete a grade component
router.delete("/planner/grades/components/:id", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid component ID" });
  }

  try {
    const [component] = await db
      .select({ id: userGradeComponents.id })
      .from(userGradeComponents)
      .innerJoin(userCourseGrades, eq(userGradeComponents.courseGradeId, userCourseGrades.id))
      .where(and(eq(userGradeComponents.id, id), eq(userCourseGrades.userId, userId)))
      .limit(1);

    if (!component) return res.status(403).json({ error: "Forbidden" });

    await db.delete(userGradeComponents).where(eq(userGradeComponents.id, id));
    return res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to delete component");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
