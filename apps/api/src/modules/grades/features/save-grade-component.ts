import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { badRequest, forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

const SaveGradeComponentSchema = z.object({
  id: z.number().int().positive().optional(),
  courseGradeId: z.number().int().positive(),
  parentId: z.number().int().positive().nullable().optional(),
  name: z.string().trim().min(1),
  weight: z.number().min(0).max(100),
  score: z.number().min(0).max(100).nullable().optional(),
  isLeaf: z.boolean().optional().default(true),
});

router.post("/planner/grades/components", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(SaveGradeComponentSchema, req, "Invalid grade component data");

  const { id, courseGradeId, parentId, name, weight, score, isLeaf } = input;

  const [courseGrade] = await db
    .select({ id: userCourseGrades.id })
    .from(userCourseGrades)
    .where(and(eq(userCourseGrades.id, courseGradeId), eq(userCourseGrades.userId, userId)))
    .limit(1);

  if (!courseGrade) throw forbidden("Forbidden");

  if (parentId != null) {
    const [parent] = await db
      .select({ id: userGradeComponents.id })
      .from(userGradeComponents)
      .where(
        and(
          eq(userGradeComponents.id, parentId),
          eq(userGradeComponents.courseGradeId, courseGradeId),
        ),
      )
      .limit(1);
    if (!parent) throw badRequest("Invalid parent component");
  }

  if (id !== undefined) {
    const [updated] = await db
      .update(userGradeComponents)
      .set({ parentId: parentId ?? null, name, weight, score: score ?? null, isLeaf, updatedAt: new Date() })
      .where(
        and(
          eq(userGradeComponents.id, id),
          eq(userGradeComponents.courseGradeId, courseGradeId),
        ),
      )
      .returning();
    if (!updated) throw notFound("Component not found");
    return res.json(updated);
  }

  const [created] = await db
    .insert(userGradeComponents)
    .values({ courseGradeId, parentId: parentId ?? null, name, weight, score: score ?? null, isLeaf })
    .returning();
  return res.json(created);
});

export default router;
