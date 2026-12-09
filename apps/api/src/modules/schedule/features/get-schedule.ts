import { Router, type IRouter } from "express";
import { db, userSchedules } from "@workspace/db";
import { eq, and, not } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

/**
 * GET /schedules/:term
 * Returns the full JSON payload of a saved schedule for a specific term.
 */
router.get("/planner/schedules/:term", requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const term = req.params.term as string;

  const [schedule] = await db
    .select()
    .from(userSchedules)
    .where(and(eq(userSchedules.userId, userId), eq(userSchedules.term, term)))
    .limit(1);

  if (!schedule) throw notFound("Schedule not found");

  res.json(schedule);
});

export default router;
