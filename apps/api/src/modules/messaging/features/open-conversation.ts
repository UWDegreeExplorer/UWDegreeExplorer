import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, usersTable } from "@workspace/db";
import { eq, and, aliasedTable } from "drizzle-orm";
import { z } from "zod";

const router: IRouter = Router();

// 2. POST /conversations - 创建或获取与某个用户的会话 (非匿名)
const CreateConversationSchema = z.object({
  targetUserId: z.number(),
});

router.post("/dm/conversations", async (req, res) => {
  const userId = req.session.userId!;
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

  // Check if user exists and is not blocked
  const [targetUser] = await db
    .select({ status: usersTable.status })
    .from(usersTable)
    .where(eq(usersTable.id, targetUserId))
    .limit(1);

  if (!targetUser) {
    res.status(404).json({ message: "Target user not found" });
    return;
  }

  if (targetUser.status === "blocked") {
    res.status(403).json({ message: "This user is blocked and cannot receive messages" });
    return;
  }

  // Find existing conversation
  const p1 = aliasedTable(conversationParticipantsTable, "p1");
  const p2 = aliasedTable(conversationParticipantsTable, "p2");

  const [existing] = await db
    .select({ id: p1.conversationId })
    .from(p1)
    .innerJoin(p2, eq(p1.conversationId, p2.conversationId))
    .where(and(eq(p1.userId, userId), eq(p2.userId, targetUserId)))
    .limit(1);

  if (existing) {
    res.json({ id: existing.id });
    return;
  }

  // Create new conversation
  const newConversationId = await db.transaction(async (tx) => {
    const [conv] = await tx
      .insert(conversationsTable)
      .values({})
      .returning({ id: conversationsTable.id });

    await tx.insert(conversationParticipantsTable).values([
      { conversationId: conv.id, userId: userId },
      { conversationId: conv.id, userId: targetUserId },
    ]);

    return conv.id;
  });

  res.status(201).json({ id: newConversationId });
});

export default router;
