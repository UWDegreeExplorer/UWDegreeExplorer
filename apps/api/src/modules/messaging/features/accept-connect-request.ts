import { Router, type IRouter } from "express";
import { db, conversationsTable, conversationParticipantsTable, connectRequestsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { eq, and, aliasedTable } from "drizzle-orm";

const router: IRouter = Router();

// 2.2 POST /connect-requests/:id/accept
router.post("/dm/connect-requests/:id/accept", async (req, res) => {
  const userId = req.session.userId!;
  const { id } = req.params;

  const [request] = await db
    .select()
    .from(connectRequestsTable)
    .where(eq(connectRequestsTable.id, id))
    .limit(1);

  if (!request || request.targetUserId !== userId) {
    res.status(404).json({ message: "Request not found" });
    return;
  }

  if (request.status !== "pending") {
    res.status(400).json({ message: "Request already handled" });
    return;
  }

  const conversationId = await db.transaction(async (tx) => {
    // 1. Mark accepted
    await tx
      .update(connectRequestsTable)
      .set({ status: "accepted", respondedAt: new Date() })
      .where(eq(connectRequestsTable.id, id));

    // 2. Create/Get conversation
    const p1 = aliasedTable(conversationParticipantsTable, "p1");
    const p2 = aliasedTable(conversationParticipantsTable, "p2");
    
    const [existingConv] = await tx
      .select({ id: p1.conversationId })
      .from(p1)
      .innerJoin(p2, eq(p1.conversationId, p2.conversationId))
      .where(and(eq(p1.userId, request.requesterId), eq(p2.userId, userId)))
      .limit(1);

    let convId = existingConv?.id;

    if (!convId) {
      const [newConv] = await tx
        .insert(conversationsTable)
        .values({})
        .returning({ id: conversationsTable.id });
      
      await tx.insert(conversationParticipantsTable).values([
        { conversationId: newConv.id, userId: request.requesterId },
        { conversationId: newConv.id, userId: userId },
      ]);
      convId = newConv.id;
    }

    // 3. Update request with conversationId
    await tx
      .update(connectRequestsTable)
      .set({ conversationId: convId })
      .where(eq(connectRequestsTable.id, id));

    // 4. Let other modules react (notifications are marked read / sent there)
    await publish(
      "messaging.connect-request-accepted",
      { connectRequestId: id, requesterId: request.requesterId, accepterId: userId, postId: request.sourcePostId, conversationId: convId },
      { db: tx },
    );

    return convId;
  });

  res.json({ conversationId });
});

export default router;
