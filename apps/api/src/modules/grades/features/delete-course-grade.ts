import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { forbidden } from "../../../shared/http/errors";

const router: IRouter = Router();

// 6. Delete a course grade entry
router.delete("/planner/grades/course/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const id = idParam(req, "id", "Invalid course grade ID");

  const [deleted] = await db
    .delete(userCourseGrades)
    .where(and(eq(userCourseGrades.id, id), eq(userCourseGrades.userId, userId)))
    .returning({ id: userCourseGrades.id });

  if (!deleted) throw forbidden("Forbidden");
  return res.json({ success: true });
});

export default router;
