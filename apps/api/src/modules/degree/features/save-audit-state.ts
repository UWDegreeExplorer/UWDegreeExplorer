import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db } from "@workspace/db";
import { userAuditStates } from "@workspace/db/schema";

const router: IRouter = Router();

/**
 * POST /audit/state
 * Saves the user's audit state
 */
router.post("/planner/audit/state", async (req: any, res) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  
  const { programSlugs, transcriptText, assignments, options } = req.body;
  
  try {
    await db.insert(userAuditStates)
      .values({
        userId: req.session.userId,
        programSlugs: programSlugs || [],
        transcriptText: transcriptText || "",
        assignments: assignments || {},
        options: options || {},
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: userAuditStates.userId,
        set: {
          programSlugs: programSlugs || [],
          transcriptText: transcriptText || "",
          assignments: assignments || {},
          options: options || {},
          updatedAt: new Date()
        }
      });
      
    return res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to save audit state");
    return res.status(500).json({ error: "Failed to save audit state" });
  }
});

export default router;
