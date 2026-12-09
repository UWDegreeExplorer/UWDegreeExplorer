import { Router, type IRouter } from "express";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/degree-rules — programs available for auditing. */
router.get("/planner/degree-rules", async (_req, res) => {
  res.json({ programs: await degreeDeps.programs.list() });
});

export default router;
