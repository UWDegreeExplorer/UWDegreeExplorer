import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { analyzeWorkload } from "../application/analyze-workload";

const router: IRouter = Router();

router.post("/planner/workload/analyze", async (req, res) => {
  const { text, courses, term } = req.body;

  if (!text && (!courses || !term)) {
    return res.status(400).json({ error: "No text or course data provided" });
  }

  try {
    const result = await analyzeWorkload({ text, courses, term });
    return res.json(result);
  } catch (error: any) {
    logger.error({ error }, "Workload analysis failed");
    return res.status(500).json({ error: error.message || "Analysis failed" });
  }
});

export default router;
