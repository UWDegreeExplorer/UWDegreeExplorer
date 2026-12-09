/** GET /admin/comments — searchable, filterable comment list. */
import { Router, type IRouter } from "express";
import { z } from "zod";
import { listComments } from "../../infrastructure/read-models/comment-view";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  postId: z.coerce.number().int().positive().optional(),
  status: z.enum(["all", "visible", "hidden", "flagged"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

router.get("/admin/comments", async (req, res) => {
  const q = ListQuery.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ message: q.error.message });
    return;
  }
  res.json(await listComments(q.data));
});

export default router;
