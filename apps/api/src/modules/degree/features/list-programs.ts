import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/degree-rules — programs available for auditing. */
router.get("/planner/degree-rules", async (_req, res) => {
  try {
    res.json({ programs: await degreeDeps.programs.list() });
  } catch (error) {
    logger.error({ error }, "Failed to list degree rules from DB");
    res.status(500).json({ message: "Failed to list degree rules" });
  }
});

export default router;
