import { Router, type IRouter } from "express";
import { z } from "zod";
import { currentUserId } from "../../../../shared/http/auth";
import { listPosts, getPost } from "../../infrastructure/admin-read-models";
import { deletePost, setPostStatus } from "../../application/commands";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  section: z.string().optional(),
  status: z.enum(["all", "visible", "hidden", "flagged"]).optional(),
  sort: z.enum(["newest", "oldest", "most_commented", "most_liked", "most_reported"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

router.get("/admin/posts", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  res.json(await listPosts(q.data));
});

router.get("/admin/posts/:id", async (req, res) => {
  const id = intParam(req.params.id);
  const detail = id ? await getPost(id) : null;
  if (!detail) {
    res.status(404).json({ error: "Post not found" });
    return;
  }
  res.json(detail);
});

router.delete("/admin/posts/:id", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await deletePost(currentUserId(req), id);
    res.status(204).end();
  } catch (err) {
    sendModerationError(res, err);
  }
});

for (const [action, status] of [["hide", "hidden"], ["restore", "visible"]] as const) {
  router.post(`/admin/posts/:id/${action}`, async (req, res) => {
    const id = intParam(req.params.id);
    if (!id) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    try {
      await setPostStatus(currentUserId(req), id, status);
      res.json((await getPost(id))!.post);
    } catch (err) {
      sendModerationError(res, err);
    }
  });
}

export default router;
