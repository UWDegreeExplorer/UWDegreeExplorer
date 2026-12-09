import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courses, userWorkloads } from "@workspace/db/schema";

const router: IRouter = Router();

router.post("/planner/workload", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  const { term, courses, score } = req.body;
  try {
    await db.insert(userWorkloads).values({ userId, term, data: courses, score }).onConflictDoUpdate({
      target: [userWorkloads.userId, userWorkloads.term],
      set: { data: courses, score, updatedAt: new Date() }
    });
    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
