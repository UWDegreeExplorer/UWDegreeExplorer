import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { analyzeWorkload } from "../application/analyze-workload";

const router: IRouter = Router();

const AnalyzeWorkloadBody = z
  .object({
    text: z.string().min(1).optional(),
    courses: z.array(z.unknown()).optional(),
    term: z.string().min(1).optional(),
  })
  .refine((d) => Boolean(d.text) || (Array.isArray(d.courses) && Boolean(d.term)), {
    message: "No text or course data provided",
  });

router.post("/planner/workload/analyze", async (req, res) => {
  const parsed = AnalyzeWorkloadBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "No text or course data provided" });
  }

  try {
    const result = await analyzeWorkload(parsed.data);
    return res.json(result);
  } catch (error) {
    logger.error({ error }, "Workload analysis failed");
    return res.status(500).json({ message: "Analysis failed" });
  }
});

export default router;
