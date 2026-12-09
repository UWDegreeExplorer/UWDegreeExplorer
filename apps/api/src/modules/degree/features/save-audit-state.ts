import { Router, type IRouter } from "express";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../access/public";
import { degreeDeps } from "../application";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

const SaveAuditStateBody = z.object({
  programSlugs: z.array(z.string()).optional().default([]),
  transcriptText: z.string().optional().default(""),
  assignments: z.record(z.string(), z.array(z.string())).optional().default({}),
  options: z.record(z.string(), z.unknown()).optional().default({}),
});

/** POST /planner/audit/state — persist the user's audit inputs. */
router.post("/planner/audit/state", requireAuth, async (req, res) => {
  const input = parseBody(SaveAuditStateBody, req, "Invalid audit state payload");

  await degreeDeps.auditStates.save(currentUserId(req), input);
  res.json({ success: true });
});

export default router;
