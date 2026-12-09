/** POST /admin/posts/:id/restore — make a hidden post visible again. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../access/public";
import { changePostVisibility } from "../../application/post-visibility";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

router.post("/admin/posts/:id/restore", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  await changePostVisibility(currentUserId(req), id, "visible");
  res.json(await loadPostView(id));
});

export default router;
