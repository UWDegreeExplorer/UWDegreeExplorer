import { Router, type IRouter } from "express";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { toggleLike } from "../application/toggle-like";

const router: IRouter = Router();

router.post("/likes/comments/:id/toggle", requireAuth, async (req, res) => {
  const commentId = parseInt(req.params.id as string);
  if (isNaN(commentId)) {
    res.status(400).json({ message: "Invalid comment ID" });
    return;
  }

  res.json(await toggleLike(currentUserId(req), { type: "comment", id: commentId }));
});

export default router;
