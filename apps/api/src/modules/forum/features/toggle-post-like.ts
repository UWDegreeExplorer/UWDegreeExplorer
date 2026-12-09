import { Router, type IRouter } from "express";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { toggleLike } from "../application/toggle-like";

const router: IRouter = Router();

router.post("/likes/posts/:id/toggle", requireAuth, async (req, res) => {
  const postId = parseInt(req.params.id as string);
  if (isNaN(postId)) {
    res.status(400).json({ message: "Invalid post ID" });
    return;
  }

  res.json(await toggleLike(currentUserId(req), { type: "post", id: postId }));
});

export default router;
