import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuth, currentUserId } from "../../access/public";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/audit/state — the signed-in user's saved audit inputs. */
router.get("/planner/audit/state", requireAuth, async (req, res) => {
  try {
    res.json({ state: await degreeDeps.auditStates.load(currentUserId(req)) });
  } catch (error) {
    logger.error({ error }, "Failed to load audit state");
    res.status(500).json({ message: "Failed to load audit state" });
  }
});

export default router;
