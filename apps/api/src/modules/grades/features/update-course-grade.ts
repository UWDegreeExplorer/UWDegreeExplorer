import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam, parseBody } from "../../../shared/http/request";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

const UpdateCourseGradeSchema = z.object({
  targetGrade: z.coerce.number().min(0).max(100),
});

router.patch("/planner/grades/course/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const id = idParam(req, "id", "Invalid course grade ID");

  const input = parseBody(UpdateCourseGradeSchema, req, "Invalid targetGrade");

  const [updated] = await db
    .update(userCourseGrades)
    .set({
      targetGrade: input.targetGrade,
      updatedAt: new Date(),
    })
    .where(and(eq(userCourseGrades.id, id), eq(userCourseGrades.userId, userId)))
    .returning();

  if (!updated) throw notFound("Course not found");
  return res.json(updated);
});

export default router;
