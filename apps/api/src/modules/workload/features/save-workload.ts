import { Router, type IRouter } from "express";
import { z } from "zod";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

const SaveWorkloadBody = z.object({
  term: z.string().trim().min(1),
  courses: z.array(z.unknown()),
  score: z.number(),
});

router.post("/planner/workload", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const parsed = SaveWorkloadBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid workload payload" });
  }

  const { term, courses, score } = parsed.data;
  try {
    await db
      .insert(userWorkloads)
      .values({ userId, term, data: courses, score })
      .onConflictDoUpdate({
        target: [userWorkloads.userId, userWorkloads.term],
        set: { data: courses, score, updatedAt: new Date() },
      });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
