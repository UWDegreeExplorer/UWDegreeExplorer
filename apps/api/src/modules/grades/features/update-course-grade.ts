import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// 7. Update course settings (e.g. targetGrade)
router.patch("/planner/grades/course/:id", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const id = req.params.id as string;
  const { targetGrade } = req.body;

  try {
    const [updated] = await db
      .update(userCourseGrades)
      .set({ 
        targetGrade: parseFloat(targetGrade), 
        updatedAt: new Date() 
      })
      .where(and(eq(userCourseGrades.id, Number(id)), eq(userCourseGrades.userId, userId)))
      .returning();

    if (!updated) return res.status(404).json({ error: "Course not found" });
    return res.json(updated);
  } catch (error) {
    logger.error({ error }, "Failed to update target grade");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
