/** POST /admin/users/:id/block — block an account and sign it out everywhere. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../access/public";
import { findAccount, setAccountStatus, endAllSessions } from "../../../identity/public";
import { assertCanBlock } from "../../domain/moderation-policy";
import { NotFoundError } from "../../../../shared/errors";
import { serializeUser } from "../../infrastructure/read-models/user-view";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

async function blockUser(actorId: number, targetId: number, reason: string | null) {
  const target = await findAccount(targetId);
  if (!target) throw new NotFoundError("User not found");
  assertCanBlock(actorId, target);
  const updated = await setAccountStatus(targetId, "blocked", reason);
  await endAllSessions(targetId);
  return updated!;
}

router.post("/admin/users/:id/block", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  const reason = typeof req.query.reason === "string" ? req.query.reason : (req.body?.reason ?? null);
  res.json(await serializeUser(await blockUser(currentUserId(req), id, reason)));
});

export default router;
