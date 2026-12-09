import { Router, type IRouter } from "express";
import { statsOverview, sectionStats, dailyStats, recentActivity, listSections } from "../../infrastructure/admin-read-models";

/** Admin dashboard read endpoints. */
const router: IRouter = Router();

router.get("/admin/stats/overview", async (_req, res) => {
  res.json(await statsOverview());
});
router.get("/admin/stats/sections", async (_req, res) => {
  res.json(await sectionStats());
});
router.get("/admin/stats/daily", async (_req, res) => {
  res.json(await dailyStats());
});
router.get("/admin/activity", async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  res.json(await recentActivity(limit));
});
router.get("/admin/sections", async (_req, res) => {
  res.json(await listSections());
});

export default router;
