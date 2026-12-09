import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { degreeDeps, runAudit, NoMatchingProgramsError } from "../application";

const router: IRouter = Router();

const RunAuditBody = z.object({
  programSlugs: z.array(z.string().min(1)).min(1),
  transcriptText: z.string().min(1),
  assignments: z.record(z.string(), z.array(z.string())).optional(),
  options: z.record(z.string(), z.unknown()).optional(),
});

/** POST /planner/audit — evaluate a transcript against one or more programs. */
router.post("/planner/audit", async (req, res) => {
  const parsed = RunAuditBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Missing programSlugs or transcriptText" });
    return;
  }

  try {
    const results = await runAudit(parsed.data, degreeDeps);
    res.json({ results });
  } catch (error) {
    if (error instanceof NoMatchingProgramsError) {
      res.status(404).json({ message: "No matching programs found" });
      return;
    }
    logger.error({ error }, "Multi-degree audit failed");
    res.status(500).json({ message: "Audit failed" });
  }
});

export default router;
