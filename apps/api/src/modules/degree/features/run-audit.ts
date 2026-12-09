import { Router, type IRouter } from "express";
import { z } from "zod";
import { degreeDeps, runAudit } from "../application";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

const RunAuditBody = z.object({
  programSlugs: z.array(z.string().min(1)).min(1),
  transcriptText: z.string().min(1),
  assignments: z.record(z.string(), z.array(z.string())).optional(),
  options: z.record(z.string(), z.unknown()).optional(),
});

/** POST /planner/audit — evaluate a transcript against one or more programs. */
router.post("/planner/audit", async (req, res) => {
  const input = parseBody(RunAuditBody, req, "Missing programSlugs or transcriptText");

  const results = await runAudit(input, degreeDeps);
  res.json({ results });
});

export default router;
