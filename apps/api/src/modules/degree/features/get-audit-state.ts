import { Router, type IRouter } from "express";
import { requireAuth, currentUserId } from "../../access/public";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/audit/state — the signed-in user's saved audit inputs. */
router.get("/planner/audit/state", requireAuth, async (req, res) => {
  res.json({ state: await degreeDeps.auditStates.load(currentUserId(req)) });
});

export default router;
