import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

const UpdateCourseGradeSchema = z.object({
  targetGrade: z.coerce.number().min(0).max(100),
});

router.patch("/planner/grades/course/:id", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid course grade ID" });
  }

  const parsed = UpdateCourseGradeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid targetGrade" });
  }

  try {
    const [updated] = await db
      .update(userCourseGrades)
      .set({
        targetGrade: parsed.data.targetGrade,
        updatedAt: new Date(),
      })
      .where(and(eq(userCourseGrades.id, id), eq(userCourseGrades.userId, userId)))
      .returning();

    if (!updated) return res.status(404).json({ error: "Course not found" });
    return res.json(updated);
  } catch (error) {
    logger.error({ error }, "Failed to update target grade");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
