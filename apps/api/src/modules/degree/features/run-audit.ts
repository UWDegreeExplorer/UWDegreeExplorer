import { Router, type IRouter } from "express";
import { RunAuditBody } from "@workspace/api-zod";
import { degreeDeps, runAudit } from "../application";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/** POST /planner/audit — evaluate a transcript against one or more programs. */
router.post("/planner/audit", async (req, res) => {
  const input = parseBody(RunAuditBody, req, "Missing programSlugs or transcriptText");

  const results = await runAudit(input, degreeDeps);
  res.json({ results });
});

export default router;
