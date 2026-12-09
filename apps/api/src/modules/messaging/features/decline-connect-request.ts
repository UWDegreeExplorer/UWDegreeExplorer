import { Router, type IRouter } from "express";
import { db, connectRequestsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { eq } from "drizzle-orm";
import { currentUserId } from "../../access/public";
import { loadPendingRequestFor } from "./_pending-connect-request";

const router: IRouter = Router();

// 2.3 POST /connect-requests/:id/decline
router.post("/dm/connect-requests/:id/decline", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;

  await loadPendingRequestFor(userId, id);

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
