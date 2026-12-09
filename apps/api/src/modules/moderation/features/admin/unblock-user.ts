/** POST /admin/users/:id/unblock — restore a blocked account. */
import { Router, type IRouter } from "express";
import { setAccountStatus } from "../../../identity/public";
import { NotFoundError } from "../../../../shared/errors";
import { serializeUser } from "../../infrastructure/read-models/user-view";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

router.post("/admin/users/:id/unblock", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  const updated = await setAccountStatus(id, "active", null);
  if (!updated) throw new NotFoundError("User not found");
  res.json(await serializeUser(updated));
});

export default router;
