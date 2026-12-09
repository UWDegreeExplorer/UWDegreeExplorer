import { Router, type IRouter } from "express";
import { SaveGradeComponentBody } from "@workspace/api-zod";
import { db } from "@workspace/db";
import { userGradeComponents } from "@workspace/db/schema";
import { ownsCourseGrade } from "../application/ownership";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { badRequest, forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/planner/grades/components", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(SaveGradeComponentBody, req, "Invalid grade component data");

  const { id, courseGradeId, parentId, weight, score, isLeaf } = input;
  const name = input.name.trim();

  if (!(await ownsCourseGrade(userId, courseGradeId))) throw forbidden();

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
