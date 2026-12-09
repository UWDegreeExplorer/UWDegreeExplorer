/** POST /admin/users/:id/block — block an account and sign it out everywhere. */
import { Router, type IRouter } from "express";
import { currentUserId } from "../../../../shared/http/auth";
import { findAccount, setAccountStatus, endAllSessions } from "../../../identity/public";
import { assertCanBlock } from "../../domain/moderation-policy";
import { NotFound } from "../../application/errors";
import { serializeUser } from "../../infrastructure/read-models/user-view";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

async function blockUser(actorId: number, targetId: number, reason: string | null) {
  const target = await findAccount(targetId);
  if (!target) throw new NotFound("User not found");
  assertCanBlock(actorId, target);
  const updated = await setAccountStatus(targetId, "blocked", reason);
  await endAllSessions(targetId);
  return updated!;
}

router.post("/admin/users/:id/block", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const reason = typeof req.query.reason === "string" ? req.query.reason : (req.body?.reason ?? null);
  try {
    res.json(await serializeUser(await blockUser(currentUserId(req), id, reason)));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
