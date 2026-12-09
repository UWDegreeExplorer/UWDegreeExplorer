import { Router, type IRouter } from "express";
import { requireAuth, currentUserId } from "../../access/public";
import { toggleLike } from "../application/toggle-like";
import { idParam } from "../../../shared/http/request";

const router: IRouter = Router();

router.post("/likes/posts/:id/toggle", requireAuth, async (req, res) => {
  const postId = idParam(req, "id", "Invalid post ID");

  res.json(await toggleLike(currentUserId(req), { type: "post", id: postId }));
});

export default router;
