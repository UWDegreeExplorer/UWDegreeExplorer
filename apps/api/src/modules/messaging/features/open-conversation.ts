import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { z } from "zod";
import { findAccount } from "../../identity/public";
import { findOrCreateDirectConversation } from "../application/conversations";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

const CreateConversationSchema = z.object({
  targetUserId: z.number(),
});

router.post("/dm/conversations", async (req, res) => {
  const userId = currentUserId(req);
  const parsed = CreateConversationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid target user ID" });
    return;
  }

  const { targetUserId } = parsed.data;

  if (targetUserId === userId) {
    res.status(400).json({ message: "You cannot message yourself" });
    return;
  }

  const targetUser = await findAccount(targetUserId);
  if (!targetUser) {
    res.status(404).json({ message: "Target user not found" });
    return;
  }

  if (targetUser.status === "blocked") {
    res.status(403).json({ message: "This user is blocked and cannot receive messages" });
    return;
  }

  const { id, created } = await db.transaction((tx) =>
    findOrCreateDirectConversation(tx, userId, targetUserId),
  );

  res.status(created ? 201 : 200).json({ id });
});

export default router;
