/** GET /admin/posts/:id — a post with all of its comments. */
import { Router, type IRouter } from "express";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { listComments } from "../../infrastructure/read-models/comment-view";
import { intParam } from "./_http";

const router: IRouter = Router();

router.get("/admin/posts/:id", async (req, res) => {
  const id = intParam(req.params.id);
  const post = id ? await loadPostView(id) : null;
  if (!post) {
    res.status(404).json({ message: "Post not found" });
    return;
  }
  const comments = await listComments({ postId: id!, status: "all", limit: 500 });
  res.json({ post, comments: comments.items });
});

export default router;
