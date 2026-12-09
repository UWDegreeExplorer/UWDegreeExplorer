/** POST /admin/posts/:id/restore — make a hidden post visible again. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../../shared/http/auth";
import { changePostVisibility } from "../../application/post-visibility";
import { loadPostView } from "../../infrastructure/read-models/post-view";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

router.post("/admin/posts/:id/restore", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    await changePostVisibility(currentUserId(req), id, "visible");
    res.json(await loadPostView(id));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
