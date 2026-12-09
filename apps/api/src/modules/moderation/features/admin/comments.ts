import { Router, type IRouter } from "express";
import { z } from "zod";
import { currentUserId } from "../../../../shared/http/auth";
import { listComments } from "../../infrastructure/admin-read-models";
import { deleteComment } from "../../application/commands";
import { intParam, sendModerationError } from "./_http";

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
    res.status(400).json({ error: q.error.message });
    return;
  }
  res.json(await listComments(q.data));
});

router.delete("/admin/comments/:id", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await deleteComment(currentUserId(req), id);
    res.status(204).end();
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
