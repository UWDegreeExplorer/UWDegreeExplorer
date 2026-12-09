import { Router, type IRouter } from "express";
import { db, connectRequestsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { eq, and } from "drizzle-orm";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

// 2.3 POST /connect-requests/:id/decline
router.post("/dm/connect-requests/:id/decline", async (req, res) => {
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

  await db.transaction(async (tx) => {
    await tx
      .update(connectRequestsTable)
      .set({ status: "declined", respondedAt: new Date() })
      .where(eq(connectRequestsTable.id, id));

    await publish("messaging.connect-request-declined", { connectRequestId: id, declinerId: userId }, { db: tx });
  });

  res.json({ ok: true });
});

export default router;
