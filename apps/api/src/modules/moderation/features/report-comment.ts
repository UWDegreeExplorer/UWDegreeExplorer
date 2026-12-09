import { Router, type IRouter } from "express";
import { ReportCommentBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../access/public";
import { submitReport } from "../application/submit-report";
import { idParam, parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

router.post("/comments/:id/report", requireAuth, async (req, res) => {
  const commentId = idParam(req, "id", "Invalid comment ID");

  const input = parseBody(ReportCommentBody, req, "Invalid report data");

  const result = await submitReport({
    reporterId: currentUserId(req),
    targetType: "comment",
    targetId: commentId,
    reason: input.reason,
    details: input.details ?? null,
  });

  if (!result.ok) {
    res.status(result.status).json({ message: result.message });
    return;
  }

  res.json({ ok: true });
});

export default router;
