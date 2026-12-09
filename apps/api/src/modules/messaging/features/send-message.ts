import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, messagesTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, and, ne, or } from "drizzle-orm";
import { z } from "zod";
import { checkParticipation } from "../domain/participation";

const router: IRouter = Router();

// 4. POST /conversations/:id/messages - 发送消息
const SendMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

router.post("/dm/conversations/:id/messages", async (req, res) => {
  const userId = req.session.userId!;
  const { id } = req.params;
  const parsed = SendMessageSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ message: "Invalid message body (must not be empty or too long)" });
    return;
  }

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) {
    res.status(404).json({ message: "Conversation not found" });
    return;
  }

  // Check if the other participant is blocked
  const [otherParticipant] = await db
    .select({ id: usersTable.id, status: usersTable.status, displayName: usersTable.displayName })
    .from(conversationParticipantsTable)
    .innerJoin(usersTable, eq(conversationParticipantsTable.userId, usersTable.id))
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        ne(conversationParticipantsTable.userId, userId)
      )
    )
    .limit(1);

  if (otherParticipant?.status === "blocked") {
    res.status(403).json({ message: "Cannot send messages to a blocked user" });
    return;
  }

  const [newMessage] = await db.transaction(async (tx) => {
    const [msg] = await tx
      .insert(messagesTable)
      .values({
        conversationId: id,
        senderId: userId,
        body: parsed.data.body,
      })
      .returning();

    await tx
      .update(conversationsTable)
      .set({ updatedAt: new Date() })
      .where(eq(conversationsTable.id, id));

    // Send notification to recipient
    if (otherParticipant) {
      await tx.insert(notificationsTable).values({
        userId: otherParticipant.id,
        actorId: userId,
        type: "dm_message",
        conversationId: id,
        actorName: "Someone", // Default for privacy, can be updated later
        metadata: { excerpt: parsed.data.body.slice(0, 50) },
      });
    }

    return [msg];
  });

  res.status(201).json(newMessage);
});

export default router;
