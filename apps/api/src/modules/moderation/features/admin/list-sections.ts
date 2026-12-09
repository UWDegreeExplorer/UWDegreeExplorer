/** GET /admin/sections — forum sections with post counts. */
import { Router, type IRouter } from "express";
import { sectionStats } from "../../infrastructure/read-models/section-stats";

const router: IRouter = Router();

router.get("/admin/sections", async (_req, res) => {
  res.json((await sectionStats()).map((s) => ({ slug: s.section, label: s.label, postCount: s.postCount })));
});

export default router;
