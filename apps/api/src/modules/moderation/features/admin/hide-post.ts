/** POST /admin/posts/:id/hide — hide a post and resolve its open reports. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../access/public";
import { changePostVisibility } from "../../application/post-visibility";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

router.post("/admin/posts/:id/hide", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }
  try {
    await changePostVisibility(currentUserId(req), id, "hidden");
    res.json(await loadPostView(id));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
