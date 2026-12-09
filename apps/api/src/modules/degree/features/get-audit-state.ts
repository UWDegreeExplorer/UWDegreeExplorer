import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db } from "@workspace/db";
import { userAuditStates } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

/**
 * GET /audit/state
 * Retrieves the user's saved audit state
 */
router.get("/planner/audit/state", async (req: any, res) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  
  try {
    const [state] = await db.select().from(userAuditStates).where(eq(userAuditStates.userId, req.session.userId)).limit(1);
    return res.json({ state: state || null });
  } catch (error) {
    logger.error({ error }, "Failed to load audit state");
    return res.status(500).json({ error: "Failed to load audit state" });
  }
});

export default router;
