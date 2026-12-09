/** GET /admin/posts/:id — a post with all of its comments. */
import { Router, type IRouter } from "express";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { listComments } from "../../infrastructure/read-models/comment-view";
import { idParam } from "../../../../shared/http/request";
import { notFound } from "../../../../shared/http/errors";

const router: IRouter = Router();

router.get("/admin/posts/:id", async (req, res) => {
  const id = idParam(req);
  const post = await loadPostView(id);
  if (!post) throw notFound("Post not found");
  const comments = await listComments({ postId: id, status: "all", limit: 500 });
  res.json({ post, comments: comments.items });
});

export default router;
