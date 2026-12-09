import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 4. Upsert a grade component
router.post("/planner/grades/components", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

  const { id, courseGradeId, parentId, name, weight, score, isLeaf } = req.body;

  try {
    // Verify ownership
    const [courseGrade] = await db
      .select()
      .from(userCourseGrades)
      .where(and(eq(userCourseGrades.id, courseGradeId), eq(userCourseGrades.userId, userId)))
      .limit(1);

    if (!courseGrade) return res.status(403).json({ error: "Forbidden" });

    if (id) {
      // Update
      const [updated] = await db
        .update(userGradeComponents)
        .set({ parentId, name, weight, score, isLeaf, updatedAt: new Date() })
        .where(eq(userGradeComponents.id, id))
        .returning();
      return res.json(updated);
    } else {
      // Create
      const [created] = await db
        .insert(userGradeComponents)
        .values({ courseGradeId, parentId, name, weight, score, isLeaf })
        .returning();
      return res.json(created);
    }
  } catch (error) {
    logger.error({ error }, "Failed to save grade component");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
