/** GET /admin/comments — searchable, filterable comment list. */
import { Router, type IRouter } from "express";
import { AdminListCommentsQueryParams } from "@workspace/api-zod";
import { listComments } from "../../infrastructure/read-models/comment-view";
import { parseQuery } from "../../../../shared/http/request";

const router: IRouter = Router();

router.get("/admin/comments", async (req, res) => {
  const query = parseQuery(AdminListCommentsQueryParams, req);
  res.json(await listComments(query));
});

export default router;
