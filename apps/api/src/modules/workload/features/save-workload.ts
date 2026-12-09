import { Router, type IRouter } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/**
 * Kept local instead of the generated @workspace/api-zod schema: the course
 * list is stored and returned as an opaque JSON blob, and the generated object
 * schema would strip any course fields the spec does not list.
 */
const SaveWorkloadBody = z.object({
  term: z.string().trim().min(1),
  courses: z.array(z.unknown()),
  score: z.number(),
});

router.post("/planner/workload", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(SaveWorkloadBody, req, "Invalid workload payload");

  const { term, courses, score } = input;
  await db
    .insert(userWorkloads)
    .values({ userId, term, data: courses, score })
    .onConflictDoUpdate({
      target: [userWorkloads.userId, userWorkloads.term],
      set: { data: courses, score, updatedAt: new Date() },
    });
  return res.json({ success: true });
});

export default router;
