import { Router, type IRouter } from "express";
import { requireAuth, currentUserId } from "../../access/public";
import { toggleLike } from "../application/toggle-like";
import { idParam } from "../../../shared/http/request";

const router: IRouter = Router();

router.post("/likes/comments/:id/toggle", requireAuth, async (req, res) => {
  const commentId = idParam(req, "id", "Invalid comment ID");

  res.json(await toggleLike(currentUserId(req), { type: "comment", id: commentId }));
});

export default router;
