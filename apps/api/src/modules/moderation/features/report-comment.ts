import { Router, type IRouter } from "express";
import { ReportCommentBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { submitReport } from "../application/submit-report";

const router: IRouter = Router();

router.post("/comments/:id/report", requireAuth, async (req, res) => {
  const commentId = parseInt(req.params.id as string);
  if (isNaN(commentId)) {
    res.status(400).json({ message: "Invalid comment ID" });
    return;
  }

  const parsed = ReportCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid report data" });
    return;
  }

  const result = await submitReport({
    reporterId: currentUserId(req),
    targetType: "comment",
    targetId: commentId,
    reason: parsed.data.reason,
    details: parsed.data.details ?? null,
  });

  if (!result.ok) {
    res.status(result.status).json({ message: result.message });
    return;
  }

  res.json({ ok: true });
});

export default router;
