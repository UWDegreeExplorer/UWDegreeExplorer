import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.delete("/planner/workload/:term", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  try {
    await db.delete(userWorkloads).where(and(eq(userWorkloads.userId, userId), eq(userWorkloads.term, term)));
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
