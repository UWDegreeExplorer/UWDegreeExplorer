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
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid course grade ID" });
  }

  try {
    const [deleted] = await db
      .delete(userCourseGrades)
      .where(and(eq(userCourseGrades.id, id), eq(userCourseGrades.userId, userId)))
      .returning({ id: userCourseGrades.id });

    if (!deleted) return res.status(403).json({ error: "Forbidden" });
    return res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to delete course grade");
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
