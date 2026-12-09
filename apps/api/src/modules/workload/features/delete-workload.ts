import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

router.delete("/planner/workload/:term", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  await db.delete(userWorkloads).where(and(eq(userWorkloads.userId, userId), eq(userWorkloads.term, term)));
  return res.json({ success: true });
});

export default router;
