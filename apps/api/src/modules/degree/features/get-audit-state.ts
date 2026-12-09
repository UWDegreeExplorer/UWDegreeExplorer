import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/audit/state — the signed-in user's saved audit inputs. */
router.get("/planner/audit/state", requireAuthJson, async (req, res) => {
  try {
    res.json({ state: await degreeDeps.auditStates.load(currentUserId(req)) });
  } catch (error) {
    logger.error({ error }, "Failed to load audit state");
    res.status(500).json({ error: "Failed to load audit state" });
  }
});

export default router;
