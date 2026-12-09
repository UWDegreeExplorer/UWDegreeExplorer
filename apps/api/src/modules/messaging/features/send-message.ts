import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, messagesTable } from "@workspace/db";
import { findAccount } from "../../identity/public";
import { publish } from "../../../shared/events/event-bus";
import { eq, and, ne } from "drizzle-orm";
import { z } from "zod";
import { checkParticipation } from "../application/participation";
import { currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { forbidden, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// 4. POST /conversations/:id/messages - 发送消息
const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

router.post("/dm/conversations/:id/messages", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;
  const input = parseBody(SendMessageSchema, req, "Invalid message body (must not be empty or too long)");

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) throw notFound("Conversation not found");

  // Check if the other participant is blocked
  const [otherParticipantRow] = await db
    .select({ userId: conversationParticipantsTable.userId })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        ne(conversationParticipantsTable.userId, userId)
      )
    )
    .limit(1);

  const otherParticipant = otherParticipantRow ? await findAccount(otherParticipantRow.userId) : null;
  if (otherParticipant?.status === "blocked") throw forbidden("Cannot send messages to a blocked user");

  const [newMessage] = await db.transaction(async (tx) => {
    const [msg] = await tx
      .insert(messagesTable)
      .values({
        conversationId: id,
        senderId: userId,
        body: input.body,
      })
      .returning();

    await tx
      .update(conversationsTable)
      .set({ updatedAt: new Date() })
      .where(eq(conversationsTable.id, id));

    if (otherParticipant) {
      await publish(
        "messaging.message-sent",
        { conversationId: id, senderId: userId, recipientId: otherParticipant.id, body: input.body },
        { db: tx },
      );
    }

    return [msg];
  });

  res.status(201).json(newMessage);
});

export default router;
