import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** POST /planner/audit/state — persist the user's audit inputs. */
router.post("/planner/audit/state", requireAuthJson, async (req, res) => {
  const { programSlugs, transcriptText, assignments, options } = req.body;
  try {
    await degreeDeps.auditStates.save(currentUserId(req), {
      programSlugs: programSlugs || [],
      transcriptText: transcriptText || "",
      assignments: assignments || {},
      options: options || {},
    });
    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to save audit state");
    res.status(500).json({ error: "Failed to save audit state" });
  }
});

export default router;
