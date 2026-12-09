import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.get("/planner/workload", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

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
