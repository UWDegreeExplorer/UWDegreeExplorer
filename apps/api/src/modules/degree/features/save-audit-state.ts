import { Router, type IRouter } from "express";
import { SaveAuditStateBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../access/public";
import { degreeDeps } from "../application";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/** POST /planner/audit/state — persist the user's audit inputs. */
router.post("/planner/audit/state", requireAuth, async (req, res) => {
  const input = parseBody(SaveAuditStateBody, req, "Invalid audit state payload");

  await degreeDeps.auditStates.save(currentUserId(req), input);
  res.json({ success: true });
});

export default router;
