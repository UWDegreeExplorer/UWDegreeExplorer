/** POST /admin/users/:id/unblock — restore a blocked account. */
import { Router, type IRouter } from "express";
import { setAccountStatus } from "../../../identity/public";
import { NotFound } from "../../application/errors";
import { serializeUser } from "../../infrastructure/read-models/user-view";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

router.post("/admin/users/:id/unblock", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }
  try {
    const updated = await setAccountStatus(id, "active", null);
    if (!updated) throw new NotFound("User not found");
    res.json(await serializeUser(updated));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
