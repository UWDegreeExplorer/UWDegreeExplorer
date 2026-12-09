import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { z } from "zod";
import { findAccount } from "../../identity/public";
import { findOrCreateDirectConversation } from "../application/conversations";
import { currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { badRequest, forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

const CreateConversationSchema = z.object({
  targetUserId: z.number(),
});

router.post("/dm/conversations", async (req, res) => {
  const userId = currentUserId(req);
  const input = parseBody(CreateConversationSchema, req, "Invalid target user ID");

  const { targetUserId } = input;

  if (targetUserId === userId) throw badRequest("You cannot message yourself");

  const targetUser = await findAccount(targetUserId);
  if (!targetUser) throw notFound("Target user not found");

  if (targetUser.status === "blocked") throw forbidden("This user is blocked and cannot receive messages");

  const { id, created } = await db.transaction((tx) =>
    findOrCreateDirectConversation(tx, userId, targetUserId),
  );

  res.status(created ? 201 : 200).json({ id });
});

export default router;
