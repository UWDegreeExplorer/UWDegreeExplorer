import { Router, type IRouter } from "express";
import { db, conversationParticipantsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { checkParticipation } from "../application/participation";
import { currentUserId } from "../../access/public";

const router: IRouter = Router();

// 5. POST /conversations/:id/read - 标记已读
router.post("/dm/conversations/:id/read", async (req, res) => {
  const userId = currentUserId(req);
  const { id } = req.params;

  const isParticipant = await checkParticipation(userId, id);
  if (!isParticipant) {
    res.status(404).json({ message: "Conversation not found" });
    return;
  }

  await db
    .update(conversationParticipantsTable)
    .set({ lastReadAt: new Date() })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, id),
        eq(conversationParticipantsTable.userId, userId)
      )
    );

  res.json({ ok: true });
});

export default router;
