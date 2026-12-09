import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { degreeDeps, runAudit, NoMatchingProgramsError } from "../application";

const router: IRouter = Router();

/** POST /planner/audit — evaluate a transcript against one or more programs. */
router.post("/planner/audit", async (req, res) => {
  const { programSlugs, transcriptText, assignments, options } = req.body;
  if (!programSlugs || !Array.isArray(programSlugs) || programSlugs.length === 0 || !transcriptText) {
    res.status(400).json({ error: "Missing programSlugs or transcriptText" });
    return;
  }

  try {
    const results = await runAudit({ programSlugs, transcriptText, assignments, options }, degreeDeps);
    res.json({ results });
  } catch (error) {
    if (error instanceof NoMatchingProgramsError) {
      res.status(404).json({ error: "No matching programs found" });
      return;
    }
    logger.error({ error }, "Multi-degree audit failed");
    res.status(500).json({ error: "Audit failed" });
  }
});

export default router;
