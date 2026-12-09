import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/planner/workload", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const results = await db
      .select({ term: userWorkloads.term, score: userWorkloads.score, updatedAt: userWorkloads.updatedAt })
      .from(userWorkloads)
      .where(eq(userWorkloads.userId, userId))
      .orderBy(sql`${userWorkloads.term} DESC`);
    return res.json(results);
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
