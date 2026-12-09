/** GET /admin/comments — searchable, filterable comment list. */
import { Router, type IRouter } from "express";
import { z } from "zod";
import { listComments } from "../../infrastructure/read-models/comment-view";
import { parseQuery } from "../../../../shared/http/request";

const router: IRouter = Router();

const ListQuery = z.object({
  search: z.string().optional(),
  postId: z.coerce.number().int().positive().optional(),
  status: z.enum(["all", "visible", "hidden", "flagged"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

router.get("/admin/comments", async (req, res) => {
  const query = parseQuery(ListQuery, req);
  res.json(await listComments(query));
});

export default router;
