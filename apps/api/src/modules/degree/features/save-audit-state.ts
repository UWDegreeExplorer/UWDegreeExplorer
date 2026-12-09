import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { requireAuthJson, currentUserId } from "../../../shared/http/auth";
import { degreeDeps } from "../application";

const router: IRouter = Router();

const SaveAuditStateBody = z.object({
  programSlugs: z.array(z.string()).optional().default([]),
  transcriptText: z.string().optional().default(""),
  assignments: z.record(z.string(), z.array(z.string())).optional().default({}),
  options: z.record(z.string(), z.unknown()).optional().default({}),
});

/** POST /planner/audit/state — persist the user's audit inputs. */
router.post("/planner/audit/state", requireAuthJson, async (req, res) => {
  const parsed = SaveAuditStateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid audit state payload" });
    return;
  }

  try {
    await degreeDeps.auditStates.save(currentUserId(req), parsed.data);
    res.json({ success: true });
  } catch (error) {
    logger.error({ error }, "Failed to save audit state");
    res.status(500).json({ error: "Failed to save audit state" });
  }
});

export default router;
