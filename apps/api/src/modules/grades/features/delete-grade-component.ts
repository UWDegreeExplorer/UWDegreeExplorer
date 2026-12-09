import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { forbidden } from "../../../shared/http/errors";

const router: IRouter = Router();

// 5. Delete a grade component
router.delete("/planner/grades/components/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const id = idParam(req, "id", "Invalid component ID");

  const [component] = await db
    .select({ id: userGradeComponents.id })
    .from(userGradeComponents)
    .innerJoin(userCourseGrades, eq(userGradeComponents.courseGradeId, userCourseGrades.id))
    .where(and(eq(userGradeComponents.id, id), eq(userCourseGrades.userId, userId)))
    .limit(1);

  if (!component) throw forbidden("Forbidden");

  await db.delete(userGradeComponents).where(eq(userGradeComponents.id, id));
  return res.json({ success: true });
});

export default router;
