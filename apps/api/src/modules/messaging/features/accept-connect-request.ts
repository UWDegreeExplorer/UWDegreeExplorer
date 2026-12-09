import { Router, type IRouter } from "express";
import { db, connectRequestsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { eq } from "drizzle-orm";
import { findOrCreateDirectConversation } from "../application/conversations";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

// 2.2 POST /connect-requests/:id/accept
router.post("/dm/connect-requests/:id/accept", async (req, res) => {
  const userId = currentUserId(req);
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
    const { id: convId } = await findOrCreateDirectConversation(tx, request.requesterId, userId);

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
