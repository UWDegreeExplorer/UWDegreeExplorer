import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { userWorkloads } from "@workspace/db/schema";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.post("/planner/workload", requireAuthJson, async (req, res) => {
  const userId = currentUserId(req);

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
