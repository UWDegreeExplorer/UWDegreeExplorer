/** POST /admin/posts/:id/hide — hide a post and resolve its open reports. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../access/public";
import { changePostVisibility } from "../../application/post-visibility";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

router.post("/admin/posts/:id/hide", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  await changePostVisibility(currentUserId(req), id, "hidden");
  res.json(await loadPostView(id));
});

export default router;
