import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

router.get("/planner/workload/:term", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  try {
    const [result] = await db
      .select()
      .from(userWorkloads)
      .where(and(eq(userWorkloads.userId, userId), eq(userWorkloads.term, term)))
      .limit(1);
    if (!result) return res.status(404).json({ message: "Not found" });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

export default router;
