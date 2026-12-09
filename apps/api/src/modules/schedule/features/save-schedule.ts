import { Router, type IRouter } from "express";
import { z } from "zod";
import { db, userSchedules } from "@workspace/db";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/**
 * Kept local instead of the generated @workspace/api-zod schema: the course
 * list is stored and returned as an opaque JSON blob, and the generated object
 * schema would strip any course fields the spec does not list.
 */
const SaveScheduleBody = z.object({
  term: z.string().trim().min(1),
  courses: z.array(z.unknown()),
});

/**
 * POST /schedules
 * Saves or updates a full term schedule for the authenticated user.
 */
router.post("/planner/schedules", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const input = parseBody(SaveScheduleBody, req, "Missing term or courses data");
  const { term, courses } = input;

  await db
    .insert(userSchedules)
    .values({
      userId,
      term,
      data: courses,
    })
    .onConflictDoUpdate({
      target: [userSchedules.userId, userSchedules.term],
      set: {
        data: courses,
        updatedAt: new Date(),
      },
    });

  res.json({ success: true, term });
});

export default router;
