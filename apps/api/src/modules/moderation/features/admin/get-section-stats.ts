/** GET /admin/stats/sections — per-section activity. */
import { Router, type IRouter } from "express";
import { sectionStats } from "../../infrastructure/read-models/section-stats";

const router: IRouter = Router();

router.get("/admin/stats/sections", async (_req, res) => {
  res.json(await sectionStats());
});

export default router;
