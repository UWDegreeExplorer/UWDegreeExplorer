import { Router, type IRouter } from "express";
import { ReportPostBody } from "@workspace/api-zod";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { submitReport } from "../application/submit-report";

const router: IRouter = Router();

router.post("/posts/:id/report", requireAuth, async (req, res) => {
  const postId = parseInt(req.params.id as string);
  if (isNaN(postId)) {
    res.status(400).json({ message: "Invalid post ID" });
    return;
  }

  const parsed = ReportPostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid report data" });
    return;
  }

  const result = await submitReport({
    reporterId: currentUserId(req),
    targetType: "post",
    targetId: postId,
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
